"""E-mail não diferencia maiúsculas: "Ana@Gmail.com" e "ana@gmail.com" são a mesma conta.

O teclado do celular costuma pôr a primeira letra em maiúscula: quem se cadastrou
assim e depois digitou tudo minúsculo recebia "e-mail ou senha incorretos".
O nome de usuário continua diferenciando ("Ana" e "ana" podem existir juntos).
"""

import uuid

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.domain.models.user import User, UserRole
from app.infrastructure.repositories.user_repository import UserRepository
from tests.integration.helpers import API, PASSWORD


async def _register(client: AsyncClient, email: str, username: str | None = None):
    username = username or f"u_{uuid.uuid4().hex[:8]}"
    return await client.post(
        f"{API}/users", json={"username": username, "email": email, "password": PASSWORD}
    )


async def test_register_saves_the_email_in_lowercase(client: AsyncClient) -> None:
    tag = uuid.uuid4().hex[:6]
    resp = await _register(client, f"Ana.Silva{tag}@Example.COM")
    assert resp.status_code == 201, resp.text
    assert resp.json()["email"] == f"ana.silva{tag}@example.com"


async def test_login_ignores_the_email_case(client: AsyncClient) -> None:
    tag = uuid.uuid4().hex[:6]
    await _register(client, f"Bia{tag}@Gmail.com")
    for typed in (f"bia{tag}@gmail.com", f"BIA{tag}@GMAIL.COM", f"  Bia{tag}@Gmail.com  "):
        resp = await client.post(
            f"{API}/auth/token", data={"username": typed, "password": PASSWORD}
        )
        assert resp.status_code == 200, typed


async def test_same_email_with_other_case_is_already_registered(client: AsyncClient) -> None:
    tag = uuid.uuid4().hex[:6]
    assert (await _register(client, f"caio{tag}@gmail.com")).status_code == 201
    resp = await _register(client, f"Caio{tag}@GMAIL.com")
    assert resp.status_code == 409
    assert resp.json()["detail"].startswith("Email")


async def test_usernames_still_differ_by_case(client: AsyncClient) -> None:
    name = f"Dani{uuid.uuid4().hex[:6]}"
    assert (await _register(client, f"a_{name}@x.com", username=name)).status_code == 201
    assert (await _register(client, f"b_{name}@x.com", username=name.lower())).status_code == 201


async def test_changing_only_the_case_of_your_email_changes_nothing(client: AsyncClient) -> None:
    tag = uuid.uuid4().hex[:6]
    email = f"eva{tag}@gmail.com"
    await _register(client, email)
    login = await client.post(f"{API}/auth/token", data={"username": email, "password": PASSWORD})
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    # sem senha: para a API é o mesmo e-mail, não uma troca
    resp = await client.patch(f"{API}/users/me", json={"email": email.upper()}, headers=headers)
    assert resp.status_code == 200, resp.text
    assert resp.json()["email"] == email


async def test_lookup_survives_old_accounts_that_differ_only_by_case(
    db_session: AsyncSession,
) -> None:
    """Contas antigas "Fê@..." e "fê@..." (de antes desta mudança) não podem dar erro 500."""
    tag = uuid.uuid4().hex[:6]
    for email in (f"Fe{tag}@Gmail.com", f"fe{tag}@gmail.com"):
        db_session.add(
            User(
                username=f"u_{uuid.uuid4().hex[:8]}",
                email=email,
                hashed_password=hash_password(PASSWORD),
                role=UserRole.user,
            )
        )
    await db_session.flush()
    repo = UserRepository(db_session)

    exact = await repo.get_by_email(f"Fe{tag}@Gmail.com")
    assert exact is not None and exact.email == f"Fe{tag}@Gmail.com"
    assert (await repo.get_by_email(f"FE{tag}@GMAIL.COM")) is not None
