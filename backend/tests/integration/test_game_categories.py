"""Categoria principal e estilos do jogo (planilha de categorias), além do gênero antigo."""

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.integration.helpers import API, make_admin, register_and_login


async def test_category_and_styles_are_saved(client: AsyncClient, db_session: AsyncSession) -> None:
    admin_id, headers = await register_and_login(client, "admin_categorias")
    await make_admin(db_session, admin_id)

    resp = await client.post(
        f"{API}/games",
        json={
            "title": "Hades",
            "genre": "Ação, Indie",
            "category": "RPG",
            "styles": ["Roguelike / Roguelite", "Hack and Slash"],
        },
        headers=headers,
    )
    assert resp.status_code == 201, resp.text
    game = resp.json()
    assert game["category"] == "RPG"
    assert game["styles"] == ["Roguelike / Roguelite", "Hack and Slash"]
    assert game["genre"] == "Ação, Indie"  # o gênero antigo continua

    resp = await client.patch(
        f"{API}/games/{game['id']}",
        json={"category": "Ação", "styles": ["Hack and Slash"]},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["category"] == "Ação"
    assert resp.json()["styles"] == ["Hack and Slash"]

    # null limpa os dois
    resp = await client.patch(
        f"{API}/games/{game['id']}", json={"category": None, "styles": None}, headers=headers
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["category"] is None
    assert resp.json()["styles"] == []


async def test_category_is_optional(client: AsyncClient, db_session: AsyncSession) -> None:
    admin_id, headers = await register_and_login(client, "admin_sem_categoria")
    await make_admin(db_session, admin_id)

    resp = await client.post(f"{API}/games", json={"title": "Sem categoria"}, headers=headers)
    assert resp.status_code == 201, resp.text
    assert resp.json()["category"] is None
    assert resp.json()["styles"] == []


async def test_unknown_category_or_style_is_rejected(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    admin_id, headers = await register_and_login(client, "admin_categoria_invalida")
    await make_admin(db_session, admin_id)

    for extra in (
        {"category": "Indie"},
        {"category": "RPG", "styles": ["Indie"]},
        {"category": "RPG", "styles": ["JRPG (Japanese RPG)"] * 2},
        {
            "category": "RPG",
            "styles": [
                "JRPG (Japanese RPG)",
                "Soulslike",
                "MMORPG",
                "Dungeon Crawler",
            ],
        },
    ):
        resp = await client.post(f"{API}/games", json={"title": "Jogo", **extra}, headers=headers)
        assert resp.status_code == 422, (extra, resp.text)
