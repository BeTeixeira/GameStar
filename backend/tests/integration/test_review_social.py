"""Comentários da página do jogo: spoiler, curtidas ("útil"), ordenação, filtro de amigos
e o resumo de amigos que jogaram (GET /games/{id}/friends)."""

import uuid
from datetime import UTC, datetime, timedelta

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.models.review import Review
from tests.integration.helpers import API, create_game, make_admin, register_and_login


async def _user(client: AsyncClient) -> dict:
    name = f"u_{uuid.uuid4().hex[:8]}"
    user_id, headers = await register_and_login(client, name)
    return {"id": user_id, "username": name, "headers": headers}


async def _game(client: AsyncClient, db_session: AsyncSession) -> str:
    admin = await _user(client)
    await make_admin(db_session, admin["id"])
    return await create_game(client, admin["headers"], f"Jogo {uuid.uuid4().hex[:4]}")


async def _review(client: AsyncClient, user: dict, game_id: str, rating: int = 8, **extra) -> dict:
    resp = await client.post(
        f"{API}/reviews",
        json={"game_id": game_id, "rating": rating, "body": "Comentário de teste.", **extra},
        headers=user["headers"],
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


async def _befriend(client: AsyncClient, a: dict, b: dict) -> None:
    resp = await client.post(
        f"{API}/friends/requests", json={"username": b["username"]}, headers=a["headers"]
    )
    assert resp.status_code == 201, resp.text
    resp = await client.post(
        f"{API}/friends/requests/{resp.json()['id']}/accept", headers=b["headers"]
    )
    assert resp.status_code == 200, resp.text


async def _list(client: AsyncClient, game_id: str, headers: dict | None = None, **params):
    resp = await client.get(f"{API}/reviews/game/{game_id}", params=params, headers=headers or {})
    assert resp.status_code == 200, resp.text
    return resp.json()


async def test_spoiler_flag_defaults_false_and_can_be_changed(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    game_id = await _game(client, db_session)
    author = await _user(client)
    review = await _review(client, author, game_id, is_spoiler=True)
    assert review["is_spoiler"] is True

    resp = await client.patch(
        f"{API}/reviews/{review['id']}", json={"is_spoiler": False}, headers=author["headers"]
    )
    assert resp.status_code == 200
    assert resp.json()["is_spoiler"] is False

    other = await _review(client, await _user(client), game_id)
    assert other["is_spoiler"] is False


async def test_like_and_unlike_review(client: AsyncClient, db_session: AsyncSession) -> None:
    game_id = await _game(client, db_session)
    author, fan = await _user(client), await _user(client)
    review = await _review(client, author, game_id)

    for _ in range(2):  # curtir de novo não conta duas vezes
        resp = await client.post(f"{API}/reviews/{review['id']}/like", headers=fan["headers"])
        assert resp.status_code == 204

    [item] = await _list(client, game_id, fan["headers"])
    assert (item["like_count"], item["liked_by_me"]) == (1, True)
    [item] = await _list(client, game_id)
    assert (item["like_count"], item["liked_by_me"]) == (1, False)

    resp = await client.delete(f"{API}/reviews/{review['id']}/like", headers=fan["headers"])
    assert resp.status_code == 204
    [item] = await _list(client, game_id, fan["headers"])
    assert (item["like_count"], item["liked_by_me"]) == (0, False)


async def test_like_rules(client: AsyncClient, db_session: AsyncSession) -> None:
    game_id = await _game(client, db_session)
    author = await _user(client)
    review = await _review(client, author, game_id)

    own = await client.post(f"{API}/reviews/{review['id']}/like", headers=author["headers"])
    assert own.status_code == 400
    anon = await client.post(f"{API}/reviews/{review['id']}/like")
    assert anon.status_code == 401
    missing = await client.post(f"{API}/reviews/{uuid.uuid4()}/like", headers=author["headers"])
    assert missing.status_code == 404


async def test_sort_by_useful(client: AsyncClient, db_session: AsyncSession) -> None:
    game_id = await _game(client, db_session)
    older = await _review(client, await _user(client), game_id)
    newer = await _review(client, await _user(client), game_id)
    # SQLite grava a data em segundos: fixa a ordem para o teste não depender do relógio
    row = await db_session.get(Review, uuid.UUID(older["id"]))
    row.created_at = datetime.now(UTC) - timedelta(days=1)
    await db_session.flush()
    fans = [await _user(client) for _ in range(2)]
    for fan in fans:
        await client.post(f"{API}/reviews/{older['id']}/like", headers=fan["headers"])

    recent = await _list(client, game_id)
    assert [r["id"] for r in recent] == [newer["id"], older["id"]]
    useful = await _list(client, game_id, sort="useful")
    assert [r["id"] for r in useful] == [older["id"], newer["id"]]
    assert useful[0]["like_count"] == 2


async def test_friends_only_filter(client: AsyncClient, db_session: AsyncSession) -> None:
    game_id = await _game(client, db_session)
    me, friend, stranger = await _user(client), await _user(client), await _user(client)
    await _befriend(client, me, friend)
    friend_review = await _review(client, friend, game_id)
    await _review(client, stranger, game_id)

    items = await _list(client, game_id, me["headers"], friends_only="true")
    assert [r["id"] for r in items] == [friend_review["id"]]

    anon = await client.get(f"{API}/reviews/game/{game_id}", params={"friends_only": "true"})
    assert anon.status_code == 401


async def test_friends_summary(client: AsyncClient, db_session: AsyncSession) -> None:
    game_id = await _game(client, db_session)
    me = await _user(client)

    resp = await client.get(f"{API}/games/{game_id}/friends", headers=me["headers"])
    assert resp.status_code == 200
    assert resp.json() == {
        "friends_total": 0,
        "friend_count": 0,
        "friend_average": None,
        "playing_now": 0,
        "friends": [],
        "completed_count": 0,
        "completed_by": [],
    }

    commenter, player, idle = await _user(client), await _user(client), await _user(client)
    for friend in (commenter, player, idle):
        await _befriend(client, me, friend)
    await _review(client, commenter, game_id, rating=6)
    resp = await client.put(
        f"{API}/library/{game_id}", json={"status": "playing"}, headers=player["headers"]
    )
    assert resp.status_code == 200, resp.text
    await _review(client, await _user(client), game_id, rating=10)  # não é amigo

    data = (await client.get(f"{API}/games/{game_id}/friends", headers=me["headers"])).json()
    assert data["friends_total"] == 3
    assert data["friend_count"] == 2
    assert data["friend_average"] == 6.0
    assert data["playing_now"] == 1
    assert {f["username"] for f in data["friends"]} == {commenter["username"], player["username"]}

    anon = await client.get(f"{API}/games/{game_id}/friends")
    assert anon.status_code == 401
