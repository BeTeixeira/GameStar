"""Erros que antes viravam 500 (ou mensagem enganosa) e agora têm resposta clara."""

import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token
from app.domain.models.user import User
from app.domain.schemas.user import UserCreate, UserUpdate
from app.infrastructure.exceptions import ConflictError
from app.infrastructure.repositories.user_repository import UserRepository
from tests.integration.helpers import (
    API,
    PASSWORD,
    create_game,
    make_admin,
    register_and_login,
)

# bcrypt só aceita até 72 bytes; acento conta 2 bytes
LONG_ASCII = "a" * 73
LONG_ACCENTS = "é" * 37  # 37 letras, 74 bytes


# ── Senha com mais de 72 bytes ────────────────────────────


@pytest.mark.parametrize("password", [LONG_ASCII, LONG_ACCENTS])
async def test_register_rejects_password_over_72_bytes(
    client: AsyncClient, password: str
) -> None:
    name = f"u_{uuid.uuid4().hex[:8]}"
    body = {"username": name, "email": f"{name}@example.com", "password": password}
    resp = await client.post(f"{API}/users", json=body)
    assert resp.status_code == 422, resp.text
    assert "72" in resp.json()["detail"][0]["msg"]


async def test_register_accepts_password_of_exactly_72_bytes(client: AsyncClient) -> None:
    name = f"u_{uuid.uuid4().hex[:8]}"
    body = {"username": name, "email": f"{name}@example.com", "password": "a" * 72}
    resp = await client.post(f"{API}/users", json=body)
    assert resp.status_code == 201, resp.text


async def test_login_with_very_long_password_is_just_wrong_password(client: AsyncClient) -> None:
    name = f"u_{uuid.uuid4().hex[:8]}"
    await register_and_login(client, name)
    resp = await client.post(
        f"{API}/auth/token", data={"username": f"{name}@example.com", "password": "a" * 100}
    )
    assert resp.status_code == 401, resp.text


async def test_change_password_rejects_new_password_over_72_bytes(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)
    resp = await client.post(
        f"{API}/users/me/password",
        json={"current_password": PASSWORD, "new_password": LONG_ASCII},
        headers=headers,
    )
    assert resp.status_code == 422, resp.text


async def test_delete_account_with_very_long_password_is_just_wrong_password(
    client: AsyncClient,
) -> None:
    _, headers = await register_and_login(client)
    resp = await client.request(
        "DELETE", f"{API}/users/me", json={"password": "a" * 100}, headers=headers
    )
    assert resp.status_code == 400, resp.text


# ── Token assinado com identificação inválida ─────────────


@pytest.mark.parametrize("subject", ["não-é-um-uuid", "123"])
async def test_token_with_invalid_subject_is_401(client: AsyncClient, subject: str) -> None:
    headers = {"Authorization": f"Bearer {create_access_token(subject)}"}
    resp = await client.get(f"{API}/users/me", headers=headers)
    assert resp.status_code == 401, resp.text


# ── Avaliar jogo que não existe ───────────────────────────


async def test_review_for_missing_game_is_404_not_already_reviewed(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)
    resp = await client.post(
        f"{API}/reviews", json={"game_id": str(uuid.uuid4()), "rating": 8}, headers=headers
    )
    assert resp.status_code == 404, resp.text
    assert "already" not in resp.json()["detail"]


# ── Cadastro ou troca simultâneos com o mesmo e-mail/usuário ──


async def test_duplicate_email_slipping_past_the_check_is_conflict(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    """Dois cadastros quase juntos passam pela checagem; o banco barra o segundo."""
    name = f"u_{uuid.uuid4().hex[:8]}"
    await register_and_login(client, name)
    repo = UserRepository(db_session)

    with pytest.raises(ConflictError):
        await repo.create(
            UserCreate(username=f"{name}_2", email=f"{name}@example.com", password=PASSWORD)
        )
    # a sessão continua utilizável depois do conflito (o resto da requisição não quebra)
    assert (await db_session.execute(select(User).where(User.username == name))).scalar_one()


async def test_duplicate_username_on_update_is_conflict(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    first = f"u_{uuid.uuid4().hex[:8]}"
    await register_and_login(client, first)
    second_id, _ = await register_and_login(client)
    repo = UserRepository(db_session)
    second = await repo.get_by_id(uuid.UUID(second_id))
    assert second is not None

    with pytest.raises(ConflictError):
        await repo.update(second, UserUpdate(username=first))


# ── Erros ao editar ou apagar avaliações ──────────────────


async def test_edit_or_delete_missing_review_is_404(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)
    url = f"{API}/reviews/{uuid.uuid4()}"
    assert (await client.patch(url, json={"rating": 5}, headers=headers)).status_code == 404
    assert (await client.delete(url, headers=headers)).status_code == 404


async def test_normal_account_cannot_edit_with_expert_fields(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    admin_id, admin_headers = await register_and_login(client)
    await make_admin(db_session, admin_id)
    game_id = await create_game(client, admin_headers, title=f"Jogo {uuid.uuid4().hex[:6]}")
    _, headers = await register_and_login(client)
    body = {"game_id": game_id, "rating": 7}
    resp = await client.post(f"{API}/reviews", json=body, headers=headers)
    assert resp.status_code == 201, resp.text

    resp = await client.patch(
        f"{API}/reviews/{resp.json()['id']}", json={"title": "Análise"}, headers=headers
    )
    assert resp.status_code == 400, resp.text
