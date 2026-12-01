"""Feed de comentários (GET /feed): sorteio por semente, filtros e convites para avaliar."""

import uuid

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.models.user import User
from tests.integration.helpers import API, create_game, make_admin, register_and_login


async def _setup(client: AsyncClient, db_session: AsyncSession, games: int = 1) -> tuple:
    admin_id, admin_headers = await register_and_login(client, f"adm_{uuid.uuid4().hex[:6]}")
    await make_admin(db_session, admin_id)
    game_ids = [
        await create_game(client, admin_headers, f"Jogo {i} {uuid.uuid4().hex[:4]}")
        for i in range(games)
    ]
    return admin_headers, game_ids


async def _comment(client: AsyncClient, game_id: str, body: str | None, rating: int = 8) -> str:
    _, headers = await register_and_login(client)
    resp = await client.post(
        f"{API}/reviews",
        json={"game_id": game_id, "rating": rating, "body": body},
        headers=headers,
    )
    assert resp.status_code == 201, resp.text
    return resp.json()["id"]


async def _feed(client: AsyncClient, headers: dict, seed: int, page: int = 0, invites=False):
    resp = await client.get(
        f"{API}/feed",
        params={"seed": seed, "page": page, "invites": str(invites).lower()},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    return resp.json()


def _review_ids(page: dict) -> list[str]:
    return [item["review"]["id"] for item in page["items"] if item["kind"] == "review"]


async def test_feed_requires_login(client: AsyncClient) -> None:
    resp = await client.get(f"{API}/feed", params={"seed": 1})
    assert resp.status_code == 401


async def test_feed_shows_only_other_people_comments_with_text(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    _, (game_id,) = await _setup(client, db_session)
    shown = await _comment(client, game_id, "Ótimo jogo, recomendo!")
    await _comment(client, game_id, None)
    await _comment(client, game_id, "   ")
    banned = await _comment(client, game_id, "Comentário de conta banida")
    banned_author = (await client.get(f"{API}/reviews/{banned}")).json()["user_id"]
    (await db_session.get(User, uuid.UUID(banned_author))).is_active = False
    await db_session.flush()

    viewer_id, viewer_headers = await register_and_login(client, "quem_ve_feed")
    own = await client.post(
        f"{API}/reviews",
        json={"game_id": game_id, "rating": 6, "body": "Meu próprio comentário"},
        headers=viewer_headers,
    )
    assert own.status_code == 201

    page = await _feed(client, viewer_headers, seed=7)
    assert _review_ids(page) == [shown]
    assert page["has_more"] is False
    review = page["items"][0]["review"]
    assert review["game_title"] and "avatar_url" in review


async def test_same_seed_is_stable_and_pages_never_repeat(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    _, game_ids = await _setup(client, db_session, games=3)
    created = {await _comment(client, game_ids[i % 3], f"Comentário número {i}") for i in range(23)}
    _, headers = await register_and_login(client, "leitor_paginas")

    first = await _feed(client, headers, seed=42, page=0)
    assert _review_ids(first) == _review_ids(await _feed(client, headers, seed=42, page=0))

    seen: list[str] = []
    page, data = 0, first
    while True:
        assert len(_review_ids(data)) <= 10
        seen += _review_ids(data)
        if not data["has_more"]:
            break
        page += 1
        data = await _feed(client, headers, seed=42, page=page)
    assert len(seen) == len(set(seen)) == 23
    assert set(seen) == created

    other = await _feed(client, headers, seed=99, page=0)
    assert _review_ids(other) != _review_ids(first)
    assert (await _feed(client, headers, seed=42, page=page + 1))["items"] == []


async def test_invites_follow_the_5th_and_10th_comment_and_prefer_games_without_comments(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    _, (commented, empty) = await _setup(client, db_session, games=2)
    for i in range(12):
        await _comment(client, commented, f"Opinião {i}")
    _, headers = await register_and_login(client, "leitor_convites")

    page = await _feed(client, headers, seed=3, page=0, invites=True)
    kinds = [item["kind"] for item in page["items"]]
    assert kinds == ["review"] * 5 + ["invite"] + ["review"] * 5 + ["invite"]
    assert page["items"][5]["game"]["id"] == empty
    assert page["items"][5]["game"]["review_count"] == 0

    last = await _feed(client, headers, seed=3, page=1, invites=True)
    assert [item["kind"] for item in last["items"]] == ["review", "review", "invite"]
    assert last["has_more"] is False

    no_invites = await _feed(client, headers, seed=3, page=0, invites=False)
    assert all(item["kind"] == "review" for item in no_invites["items"])


async def test_games_already_rated_are_never_invites(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    _, (game_id,) = await _setup(client, db_session)
    await _comment(client, game_id, "Alguém comentou")
    _, headers = await register_and_login(client, "ja_avaliou")
    resp = await client.post(
        f"{API}/reviews", json={"game_id": game_id, "rating": 10, "body": None}, headers=headers
    )
    assert resp.status_code == 201

    page = await _feed(client, headers, seed=1, invites=True)
    invited = [item["game"]["id"] for item in page["items"] if item["kind"] == "invite"]
    assert game_id not in invited


async def test_invalid_seed_is_422(client: AsyncClient) -> None:
    _, headers = await register_and_login(client, "semente_ruim")
    resp = await client.get(f"{API}/feed", params={"seed": -1}, headers=headers)
    assert resp.status_code == 422


async def test_items_carry_the_game_rating_like_the_game_page(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    from tests.integration.helpers import make_expert

    _, (game_id,) = await _setup(client, db_session)
    await _comment(client, game_id, "Bom", rating=8)
    await _comment(client, game_id, None, rating=6)
    expert_id, expert_headers = await register_and_login(client, "critica_feed")
    await make_expert(db_session, expert_id)
    resp = await client.post(
        f"{API}/reviews",
        json={"game_id": game_id, "rating": 10, "body": "Obra-prima"},
        headers=expert_headers,
    )
    assert resp.status_code == 201, resp.text
    _, headers = await register_and_login(client, "ve_nota")

    page = await _feed(client, headers, seed=1)
    ratings = {item["review"]["id"]: item["game_rating"] for item in page["items"]}
    assert ratings and all(r == ratings[next(iter(ratings))] for r in ratings.values())
    rating = next(iter(ratings.values()))
    assert rating == {
        "user_average": 7.0,
        "user_count": 2,
        "expert_average": 10.0,
        "expert_count": 1,
    }
