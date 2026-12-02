"""Trocar a senha derruba os outros aparelhos; trocar o e-mail pede a senha atual.

Cada token guarda a versão da sessão (token_version). Trocar a senha aumenta a versão:
os tokens antigos param de valer e o aparelho que trocou recebe um token novo.
Token emitido antes desta mudança (sem versão) conta como versão 0.
"""

import uuid

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token
from tests.integration.helpers import API, PASSWORD, make_admin, register_and_login

NEW_PASSWORD = "NovaSenha987"


async def _login(client: AsyncClient, email: str, password: str = PASSWORD) -> dict[str, str]:
    resp = await client.post(f"{API}/auth/token", data={"username": email, "password": password})
    assert resp.status_code == 200, resp.text
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


async def _me_status(client: AsyncClient, headers: dict[str, str]) -> int:
    return (await client.get(f"{API}/users/me", headers=headers)).status_code


# ── Versão da sessão ──────────────────────────────────────


async def test_token_issued_before_this_change_still_works(client: AsyncClient) -> None:
    user_id, _ = await register_and_login(client)
    old_style = {"Authorization": f"Bearer {create_access_token(user_id)}"}  # sem "ver"
    assert await _me_status(client, old_style) == 200


async def test_password_change_keeps_this_device_and_logs_out_the_others(
    client: AsyncClient,
) -> None:
    name = f"u_{uuid.uuid4().hex[:8]}"
    _, phone = await register_and_login(client, name)
    tablet = await _login(client, f"{name}@example.com")

    resp = await client.post(
        f"{API}/users/me/password",
        json={"current_password": PASSWORD, "new_password": NEW_PASSWORD},
        headers=phone,
    )
    assert resp.status_code == 200, resp.text
    phone_new = {"Authorization": f"Bearer {resp.json()['access_token']}"}

    assert await _me_status(client, phone_new) == 200  # o aparelho que trocou continua
    assert await _me_status(client, phone) == 401  # o token antigo dele não vale mais
    assert await _me_status(client, tablet) == 401  # outro aparelho foi desconectado

    # entrar de novo com a senha nova funciona
    relogin = await _login(client, f"{name}@example.com", NEW_PASSWORD)
    assert await _me_status(client, relogin) == 200


async def test_wrong_current_password_changes_nothing(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)
    resp = await client.post(
        f"{API}/users/me/password",
        json={"current_password": "errada123", "new_password": NEW_PASSWORD},
        headers=headers,
    )
    assert resp.status_code == 400
    assert await _me_status(client, headers) == 200


# ── Trocar o e-mail pede a senha atual ────────────────────


async def test_email_change_needs_current_password(client: AsyncClient) -> None:
    name = f"u_{uuid.uuid4().hex[:8]}"
    _, headers = await register_and_login(client, name)
    new_email = f"novo_{name}@example.com"

    resp = await client.patch(f"{API}/users/me", json={"email": new_email}, headers=headers)
    assert resp.status_code == 400
    assert resp.json()["detail"] == "Current password is required to change the email."

    resp = await client.patch(
        f"{API}/users/me",
        json={"email": new_email, "current_password": "errada123"},
        headers=headers,
    )
    assert resp.status_code == 400
    assert resp.json()["detail"] == "Current password is incorrect."

    resp = await client.patch(
        f"{API}/users/me",
        json={"email": new_email, "current_password": PASSWORD},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["email"] == new_email


async def test_saving_profile_with_the_same_email_needs_no_password(client: AsyncClient) -> None:
    name = f"u_{uuid.uuid4().hex[:8]}"
    _, headers = await register_and_login(client, name)
    resp = await client.patch(
        f"{API}/users/me",
        json={"email": f"{name}@example.com", "bio": "Nova bio"},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["bio"] == "Nova bio"


async def test_owner_needs_password_on_the_id_route_too_but_admin_does_not(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    name = f"u_{uuid.uuid4().hex[:8]}"
    user_id, headers = await register_and_login(client, name)
    admin_id, admin_headers = await register_and_login(client)
    await make_admin(db_session, admin_id)
    url = f"{API}/users/{user_id}"

    resp = await client.patch(url, json={"email": f"a_{name}@example.com"}, headers=headers)
    assert resp.status_code == 400

    resp = await client.patch(url, json={"email": f"b_{name}@example.com"}, headers=admin_headers)
    assert resp.status_code == 200, resp.text
    assert resp.json()["email"] == f"b_{name}@example.com"
