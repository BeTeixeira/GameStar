"""Número do jogo no IGDB (igdb_id): salvo no jogo, opcional e sem repetição."""

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.integration.helpers import API, make_admin, register_and_login


async def test_igdb_id_is_saved_and_unique(client: AsyncClient, db_session: AsyncSession) -> None:
    admin_id, headers = await register_and_login(client, "admin_igdb_id")
    await make_admin(db_session, admin_id)

    resp = await client.post(
        f"{API}/games", json={"title": "Bloodborne", "igdb_id": 7334}, headers=headers
    )
    assert resp.status_code == 201, resp.text
    game = resp.json()
    assert game["igdb_id"] == 7334

    resp = await client.post(
        f"{API}/games", json={"title": "Bloodborne (cópia)", "igdb_id": 7334}, headers=headers
    )
    assert resp.status_code == 409, resp.text

    # editar outro jogo para o mesmo número também é recusado
    other = await client.post(f"{API}/games", json={"title": "Outro"}, headers=headers)
    resp = await client.patch(
        f"{API}/games/{other.json()['id']}", json={"igdb_id": 7334}, headers=headers
    )
    assert resp.status_code == 409, resp.text

    # o próprio jogo pode repetir o número dele
    resp = await client.patch(f"{API}/games/{game['id']}", json={"igdb_id": 7334}, headers=headers)
    assert resp.status_code == 200, resp.text


async def test_igdb_id_is_optional(client: AsyncClient, db_session: AsyncSession) -> None:
    admin_id, headers = await register_and_login(client, "admin_sem_igdb")
    await make_admin(db_session, admin_id)

    resp = await client.post(f"{API}/games", json={"title": "Jogo manual"}, headers=headers)
    assert resp.status_code == 201, resp.text
    assert resp.json()["igdb_id"] is None
