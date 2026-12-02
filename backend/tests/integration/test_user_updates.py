"""PATCH /users/{id}, remover o fundo do perfil e cadastro repetido."""

import uuid

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.integration.helpers import API, PASSWORD, make_admin, register_and_login

WEBP = b"RIFF\x24\x00\x00\x00WEBPVP8 " + b"\x00" * 64


async def test_patch_user_by_id_owner_other_admin_and_missing(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    owner_id, owner_headers = await register_and_login(client)
    _, other_headers = await register_and_login(client)
    admin_id, admin_headers = await register_and_login(client)
    await make_admin(db_session, admin_id)
    url = f"{API}/users/{owner_id}"

    resp = await client.patch(url, json={"display_name": "Dono"}, headers=owner_headers)
    assert resp.status_code == 200 and resp.json()["display_name"] == "Dono"

    resp = await client.patch(url, json={"display_name": "Intruso"}, headers=other_headers)
    assert resp.status_code == 403

    resp = await client.patch(url, json={"display_name": "Pelo admin"}, headers=admin_headers)
    assert resp.status_code == 200 and resp.json()["display_name"] == "Pelo admin"

    resp = await client.patch(
        f"{API}/users/{uuid.uuid4()}", json={"display_name": "x"}, headers=admin_headers
    )
    assert resp.status_code == 404


async def test_remove_banner(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)
    resp = await client.put(
        f"{API}/users/me/banner", files={"file": ("f.webp", WEBP, "image/webp")}, headers=headers
    )
    assert resp.status_code == 200 and resp.json()["banner_url"]

    resp = await client.delete(f"{API}/users/me/banner", headers=headers)
    assert resp.status_code == 200, resp.text
    assert resp.json()["banner_url"] is None


async def test_register_with_taken_email_or_username_is_409(client: AsyncClient) -> None:
    name = f"u_{uuid.uuid4().hex[:8]}"
    await register_and_login(client, name)

    same_email = {"username": f"{name}_b", "email": f"{name}@example.com", "password": PASSWORD}
    resp = await client.post(f"{API}/users", json=same_email)
    assert resp.status_code == 409 and resp.json()["detail"].startswith("Email")

    same_name = {"username": name, "email": f"outro_{name}@example.com", "password": PASSWORD}
    resp = await client.post(f"{API}/users", json=same_name)
    assert resp.status_code == 409 and resp.json()["detail"].startswith("Username")


async def test_admin_user_search_treats_underscore_literally(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    tag = uuid.uuid4().hex[:6]
    await register_and_login(client, f"ana_{tag}")
    await register_and_login(client, f"anaX{tag}")
    admin_id, admin_headers = await register_and_login(client)
    await make_admin(db_session, admin_id)

    resp = await client.get(f"{API}/users", params={"q": f"a_{tag}"}, headers=admin_headers)
    assert resp.status_code == 200, resp.text
    assert [u["username"] for u in resp.json()] == [f"ana_{tag}"]
