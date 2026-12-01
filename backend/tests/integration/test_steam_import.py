"""POST /games/steam-import: só admin, devolve rascunho sem salvar, avisa repetido."""

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_steam_store
from main import app
from tests.integration.helpers import API, make_admin, register_and_login
from tests.unit.test_steam_import_service import FakeSteamStore

LINK = "https://store.steampowered.com/app/1145360/Hades/"


@pytest.fixture(autouse=True)
def fake_steam():
    app.dependency_overrides[get_steam_store] = lambda: FakeSteamStore()
    yield
    app.dependency_overrides.pop(get_steam_store, None)


async def test_only_admin_can_import(client: AsyncClient) -> None:
    _, headers = await register_and_login(client, "comum_steam")
    resp = await client.post(f"{API}/games/steam-import", json={"url": LINK}, headers=headers)
    assert resp.status_code == 403


async def test_import_returns_draft_without_saving(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    admin_id, headers = await register_and_login(client, "admin_importa")
    await make_admin(db_session, admin_id)

    resp = await client.post(f"{API}/games/steam-import", json={"url": LINK}, headers=headers)
    assert resp.status_code == 200, resp.text
    draft = resp.json()
    assert draft["title"] == "Hades" and draft["steam_app_id"] == 1145360
    assert draft["genre"] == "Ação, Indie, RPG"

    games = (await client.get(f"{API}/games", params={"q": "Hades"})).json()
    assert not [g for g in games if g["steam_app_id"] == 1145360]

    # o admin salva o rascunho; importar de novo avisa que já existe
    resp = await client.post(f"{API}/games", json=draft, headers=headers)
    assert resp.status_code == 201, resp.text
    resp = await client.post(f"{API}/games/steam-import", json={"url": LINK}, headers=headers)
    assert resp.status_code == 409


async def test_invalid_link_is_400(client: AsyncClient, db_session: AsyncSession) -> None:
    admin_id, headers = await register_and_login(client, "admin_link_ruim")
    await make_admin(db_session, admin_id)
    resp = await client.post(
        f"{API}/games/steam-import", json={"url": "https://google.com"}, headers=headers
    )
    assert resp.status_code == 400
