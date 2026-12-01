"""Número do jogo na Steam (steam_app_id): salvo no jogo e sem repetição."""

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.integration.helpers import API, make_admin, register_and_login


async def test_steam_app_id_is_saved_and_unique(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    admin_id, headers = await register_and_login(client, "admin_steam_id")
    await make_admin(db_session, admin_id)

    resp = await client.post(
        f"{API}/games", json={"title": "Hades", "steam_app_id": 1145360}, headers=headers
    )
    assert resp.status_code == 201, resp.text
    assert resp.json()["steam_app_id"] == 1145360

    resp = await client.post(
        f"{API}/games", json={"title": "Hades (cópia)", "steam_app_id": 1145360}, headers=headers
    )
    assert resp.status_code == 409, resp.text


async def test_steam_app_id_is_optional(client: AsyncClient, db_session: AsyncSession) -> None:
    admin_id, headers = await register_and_login(client, "admin_sem_steam")
    await make_admin(db_session, admin_id)

    resp = await client.post(f"{API}/games", json={"title": "Jogo manual"}, headers=headers)
    assert resp.status_code == 201, resp.text
    assert resp.json()["steam_app_id"] is None
