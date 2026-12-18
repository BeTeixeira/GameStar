"""Rotas do IGDB: busca e importação só para admin, rascunho sem salvar, aviso de repetido."""

import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies import get_igdb_store, get_steam_store
from main import app
from tests.integration.helpers import API, make_admin, register_and_login
from tests.unit.test_igdb_import_service import FakeIgdb, FakeSteam

LINK = "https://www.igdb.com/games/the-witcher-3-wild-hunt"


@pytest.fixture(autouse=True)
def fake_sources():
    app.dependency_overrides[get_igdb_store] = lambda: FakeIgdb()
    app.dependency_overrides[get_steam_store] = lambda: FakeSteam()
    yield
    app.dependency_overrides.pop(get_igdb_store, None)
    app.dependency_overrides.pop(get_steam_store, None)


async def _admin(client: AsyncClient, db_session: AsyncSession, name: str) -> dict[str, str]:
    admin_id, headers = await register_and_login(client, name)
    await make_admin(db_session, admin_id)
    return headers


async def test_only_admin_can_search_or_import(client: AsyncClient) -> None:
    _, headers = await register_and_login(client, "comum_igdb")
    resp = await client.get(f"{API}/games/igdb-search", params={"q": "witcher"}, headers=headers)
    assert resp.status_code == 403
    resp = await client.post(f"{API}/games/igdb-import", json={"url": LINK}, headers=headers)
    assert resp.status_code == 403


async def test_search(client: AsyncClient, db_session: AsyncSession) -> None:
    headers = await _admin(client, db_session, "admin_busca_igdb")
    resp = await client.get(f"{API}/games/igdb-search", params={"q": "witcher"}, headers=headers)
    assert resp.status_code == 200, resp.text
    first = resp.json()[0]
    assert first["igdb_id"] == 1942 and first["year"] == 2015
    assert first["platforms"] == ["PC", "PS4"]


async def test_import_returns_draft_without_saving(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    headers = await _admin(client, db_session, "admin_importa_igdb")

    resp = await client.post(f"{API}/games/igdb-import", json={"url": LINK}, headers=headers)
    assert resp.status_code == 200, resp.text
    draft = resp.json()
    assert draft["igdb_id"] == 1942 and draft["steam_app_id"] == 292030
    assert draft["category"] == "RPG"
    assert draft["description_in_english"] is False

    games = (await client.get(f"{API}/games", params={"q": "Witcher"})).json()
    assert games == []

    # o admin salva o rascunho como veio; importar de novo avisa que já existe
    resp = await client.post(f"{API}/games", json=draft, headers=headers)
    assert resp.status_code == 201, resp.text
    assert resp.json()["igdb_id"] == 1942
    resp = await client.post(f"{API}/games/igdb-import", json={"url": "1942"}, headers=headers)
    assert resp.status_code == 409


async def test_errors(client: AsyncClient, db_session: AsyncSession) -> None:
    headers = await _admin(client, db_session, "admin_erros_igdb")
    resp = await client.post(
        f"{API}/games/igdb-import", json={"url": "https://google.com"}, headers=headers
    )
    assert resp.status_code == 400
    resp = await client.post(f"{API}/games/igdb-import", json={"url": "99"}, headers=headers)
    assert resp.status_code == 404
    resp = await client.get(f"{API}/games/igdb-search", params={"q": "a"}, headers=headers)
    assert resp.status_code == 400


async def test_not_configured_is_400(client: AsyncClient, db_session: AsyncSession) -> None:
    app.dependency_overrides[get_igdb_store] = lambda: None
    headers = await _admin(client, db_session, "admin_sem_chave_igdb")
    resp = await client.post(f"{API}/games/igdb-import", json={"url": LINK}, headers=headers)
    assert resp.status_code == 400
    assert "not configured" in resp.text


# ── Plataformas dos jogos que já estão no catálogo ───────


async def test_platforms_from_igdb_for_a_saved_game(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    headers = await _admin(client, db_session, "admin_plataformas_igdb")
    resp = await client.post(
        f"{API}/games", json={"title": "The Witcher 3", "igdb_id": 1942}, headers=headers
    )
    game_id = resp.json()["id"]
    expected = ["steam", "gog", "playstation", "xbox", "switch"]

    # simulação: mostra sem salvar
    resp = await client.post(
        f"{API}/games/{game_id}/igdb-platforms", params={"save": False}, headers=headers
    )
    assert resp.status_code == 200, resp.text
    assert resp.json() == {"platforms": expected, "saved": False}
    assert (await client.get(f"{API}/games/{game_id}")).json()["platforms"] == []

    resp = await client.post(f"{API}/games/{game_id}/igdb-platforms", headers=headers)
    assert resp.json() == {"platforms": expected, "saved": True}
    assert (await client.get(f"{API}/games/{game_id}")).json()["platforms"] == expected


async def test_platforms_from_igdb_errors(client: AsyncClient, db_session: AsyncSession) -> None:
    headers = await _admin(client, db_session, "admin_plataformas_erros")
    resp = await client.post(f"{API}/games", json={"title": "Sem IGDB"}, headers=headers)
    game_id = resp.json()["id"]

    resp = await client.post(f"{API}/games/{game_id}/igdb-platforms", headers=headers)
    assert resp.status_code == 400  # jogo sem número do IGDB
    missing = "00000000-0000-0000-0000-000000000000"
    resp = await client.post(f"{API}/games/{missing}/igdb-platforms", headers=headers)
    assert resp.status_code == 404

    _, common = await register_and_login(client, "comum_plataformas")
    resp = await client.post(f"{API}/games/{game_id}/igdb-platforms", headers=common)
    assert resp.status_code == 403
