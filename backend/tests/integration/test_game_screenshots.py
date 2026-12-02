from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.integration.helpers import API, create_game, make_admin, register_and_login

SHOTS = [
    "https://cdn.example.com/apps/1/ss_1.jpg",
    "https://cdn.example.com/apps/1/ss_2.jpg",
]


async def _admin(client: AsyncClient, db_session: AsyncSession) -> dict[str, str]:
    admin_id, headers = await register_and_login(client)
    await make_admin(db_session, admin_id)
    return headers


async def test_game_without_screenshots_returns_empty_list(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    headers = await _admin(client, db_session)
    game_id = await create_game(client, headers)

    resp = await client.get(f"{API}/games/{game_id}")
    assert resp.status_code == 200
    assert resp.json()["screenshots"] == []


async def test_game_keeps_screenshot_order(client: AsyncClient, db_session: AsyncSession) -> None:
    headers = await _admin(client, db_session)
    resp = await client.post(
        f"{API}/games", json={"title": "Com fotos", "screenshots": SHOTS}, headers=headers
    )
    assert resp.status_code == 201, resp.text
    game_id = resp.json()["id"]

    listed = await client.get(f"{API}/games")
    assert next(g for g in listed.json() if g["id"] == game_id)["screenshots"] == SHOTS


async def test_admin_can_replace_screenshots(client: AsyncClient, db_session: AsyncSession) -> None:
    headers = await _admin(client, db_session)
    game_id = await create_game(client, headers)

    resp = await client.patch(
        f"{API}/games/{game_id}", json={"screenshots": SHOTS[:1]}, headers=headers
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["screenshots"] == SHOTS[:1]


async def test_screenshot_list_is_capped(client: AsyncClient, db_session: AsyncSession) -> None:
    headers = await _admin(client, db_session)
    too_many = [f"https://cdn.example.com/ss_{i}.jpg" for i in range(21)]

    resp = await client.post(
        f"{API}/games", json={"title": "Demais", "screenshots": too_many}, headers=headers
    )
    assert resp.status_code == 422


async def test_null_screenshots_clears_the_gallery(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    headers = await _admin(client, db_session)
    resp = await client.post(
        f"{API}/games", json={"title": "Limpar", "screenshots": SHOTS}, headers=headers
    )
    game_id = resp.json()["id"]

    resp = await client.patch(f"{API}/games/{game_id}", json={"screenshots": None}, headers=headers)
    assert resp.status_code == 200, resp.text
    assert resp.json()["screenshots"] == []
