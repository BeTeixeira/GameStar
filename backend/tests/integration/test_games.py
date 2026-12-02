"""Catálogo: busca (?q=) por título, desenvolvedora ou gênero, paginação e 404."""

import uuid

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.integration.helpers import API, make_admin, register_and_login

Headers = dict[str, str]


async def _admin(client: AsyncClient, db_session: AsyncSession) -> Headers:
    admin_id, headers = await register_and_login(client)
    await make_admin(db_session, admin_id)
    return headers


async def _create(client: AsyncClient, headers: Headers, **fields: str) -> str:
    resp = await client.post(f"{API}/games", json=fields, headers=headers)
    assert resp.status_code == 201, resp.text
    return resp.json()["id"]


async def _search(client: AsyncClient, q: str, **params: int) -> list[str]:
    resp = await client.get(f"{API}/games", params={"q": q, **params})
    assert resp.status_code == 200, resp.text
    return [g["title"] for g in resp.json()]


async def test_search_matches_title_developer_and_genre(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    headers = await _admin(client, db_session)
    tag = uuid.uuid4().hex[:6]
    await _create(client, headers, title=f"Aventura {tag}", genre="RPG")
    await _create(client, headers, title="Corrida X", developer=f"Estúdio {tag}")
    await _create(client, headers, title="Quebra-cabeça Y", genre=f"Puzzle{tag}")
    await _create(client, headers, title="Outro jogo", genre="Esporte")

    found = await _search(client, tag)
    assert sorted(found) == sorted([f"Aventura {tag}", "Corrida X", "Quebra-cabeça Y"])
    # não diferencia maiúsculas e ignora espaços nas pontas
    assert f"Aventura {tag}" in await _search(client, f"  AVENTURA {tag.upper()}  ")


async def test_search_without_match_is_empty(client: AsyncClient) -> None:
    assert await _search(client, f"nada-{uuid.uuid4().hex}") == []


async def test_blank_search_lists_the_catalog(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    headers = await _admin(client, db_session)
    await _create(client, headers, title=f"Catálogo {uuid.uuid4().hex[:6]}")
    resp = await client.get(f"{API}/games", params={"q": "   "})
    assert resp.status_code == 200 and len(resp.json()) >= 1


async def test_search_pagination(client: AsyncClient, db_session: AsyncSession) -> None:
    headers = await _admin(client, db_session)
    tag = uuid.uuid4().hex[:6]
    for letter in "ABC":
        await _create(client, headers, title=f"{letter} {tag}")

    first = await _search(client, tag, limit=2)
    second = await _search(client, tag, limit=2, skip=2)
    assert first == [f"A {tag}", f"B {tag}"]
    assert second == [f"C {tag}"]


async def test_missing_game_is_404_for_get_patch_and_delete(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    headers = await _admin(client, db_session)
    url = f"{API}/games/{uuid.uuid4()}"

    assert (await client.get(url)).status_code == 404
    assert (await client.patch(url, json={"title": "Novo"}, headers=headers)).status_code == 404
    assert (await client.delete(url, headers=headers)).status_code == 404


async def test_percent_and_underscore_are_searched_literally(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    """% e _ digitados na busca não viram curinga do LIKE."""
    headers = await _admin(client, db_session)
    tag = uuid.uuid4().hex[:6]
    await _create(client, headers, title=f"Jogo_{tag}")
    await _create(client, headers, title=f"JogoX{tag}")
    await _create(client, headers, title=f"100% Laranja {tag}")
    await _create(client, headers, title=f"1000 Laranjas {tag}")

    assert await _search(client, f"o_{tag}") == [f"Jogo_{tag}"]
    assert await _search(client, f"100% Laranja {tag}") == [f"100% Laranja {tag}"]
    assert await _search(client, "%") != []  # um % sozinho acha o título que tem %
    assert f"JogoX{tag}" not in await _search(client, "%")
