"""Partes sociais do app: amigos jogando agora, sugestões, mais comentados e filtro do feed."""

import uuid
from datetime import UTC, datetime, timedelta

from httpx import AsyncClient
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.models.library_entry import LibraryEntry
from app.domain.models.review import Review
from app.domain.models.user import User
from tests.integration.helpers import API, create_game, make_admin, make_expert, register_and_login


async def _person(client: AsyncClient, name: str) -> dict:
    user_id, headers = await register_and_login(client, name)
    return {"id": user_id, "username": name, "headers": headers}


async def _people(client: AsyncClient, *names: str) -> list[dict]:
    return [await _person(client, name) for name in names]


async def _request(client: AsyncClient, frm: dict, to: dict) -> str:
    resp = await client.post(
        f"{API}/friends/requests", json={"username": to["username"]}, headers=frm["headers"]
    )
    assert resp.status_code == 201, resp.text
    return resp.json()["id"]


async def _befriend(client: AsyncClient, a: dict, b: dict) -> None:
    request_id = await _request(client, a, b)
    resp = await client.post(f"{API}/friends/requests/{request_id}/accept", headers=b["headers"])
    assert resp.status_code == 200, resp.text


async def _games(client: AsyncClient, db_session: AsyncSession, count: int = 1) -> list[str]:
    admin_id, headers = await register_and_login(client, f"adm_{uuid.uuid4().hex[:6]}")
    await make_admin(db_session, admin_id)
    return [await create_game(client, headers, f"Jogo {i}") for i in range(count)]


async def _set_status(client: AsyncClient, who: dict, game_id: str, status: str) -> None:
    resp = await client.put(
        f"{API}/library/{game_id}", json={"status": status}, headers=who["headers"]
    )
    assert resp.status_code in (200, 201), resp.text


async def _review(
    client: AsyncClient, who: dict, game_id: str, body: str | None = "Muito bom", rating: int = 8
) -> str:
    resp = await client.post(
        f"{API}/reviews",
        json={"game_id": game_id, "rating": rating, "body": body},
        headers=who["headers"],
    )
    assert resp.status_code == 201, resp.text
    return resp.json()["id"]


async def _get(client: AsyncClient, who: dict, path: str, **params: object):
    resp = await client.get(f"{API}{path}", params=params, headers=who["headers"])
    assert resp.status_code == 200, resp.text
    return resp.json()


async def _change(db_session: AsyncSession, who: dict, **fields: object) -> None:
    user = await db_session.get(User, uuid.UUID(who["id"]))
    for field, value in fields.items():
        setattr(user, field, value)
    await db_session.flush()


async def test_social_routes_require_login(client: AsyncClient) -> None:
    for path in ("/friends/playing", "/friends/suggestions", "/games/trending"):
        assert (await client.get(f"{API}{path}")).status_code == 401, path


async def test_social_routes_are_empty_without_friends_and_for_experts(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    lonely, expert = await _people(client, "sozinho", "critica")
    await make_expert(db_session, expert["id"])
    for who in (lonely, expert):
        assert await _get(client, who, "/friends/playing") == []
        assert await _get(client, who, "/friends/suggestions") == []
        assert await _get(client, who, "/games/trending", scope="friends") == []
        assert (await _get(client, who, "/feed", seed=1, scope="friends"))["items"] == []


async def test_playing_shows_the_latest_game_of_each_friend(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    old, new, done = await _games(client, db_session, 3)
    ana, bia, caio, stranger = await _people(client, "ana", "bia", "caio", "estranho")
    await _befriend(client, ana, bia)
    await _befriend(client, caio, ana)
    await _set_status(client, bia, old, "playing")
    # o relógio do SQLite só tem segundos: separa as duas marcações
    await db_session.execute(
        update(LibraryEntry).values(updated_at=datetime.now(UTC) - timedelta(days=2))
    )
    await _set_status(client, bia, new, "playing")
    await _set_status(client, caio, done, "completed")
    await _set_status(client, stranger, new, "playing")
    await _review(client, bia, new, rating=9)

    (item,) = await _get(client, ana, "/friends/playing")
    assert item["friend"]["username"] == "bia"
    assert item["game"]["id"] == new
    assert item["game"]["title"] == "Jogo 1"
    assert item["since"]
    assert item["game_rating"]["user_average"] == 9

    # quem para de jogar ou é banido sai da faixa
    await _set_status(client, caio, done, "playing")
    assert len(await _get(client, ana, "/friends/playing")) == 2
    assert len(await _get(client, ana, "/friends/playing", limit=1)) == 1
    await _change(db_session, bia, is_active=False)
    shown = await _get(client, ana, "/friends/playing")
    assert [i["friend"]["username"] for i in shown] == ["caio"]


async def test_playing_shows_a_private_friend_only_to_friends(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    (game,) = await _games(client, db_session)
    ana, bia, stranger = await _people(client, "ana", "bia", "estranho")
    await _befriend(client, ana, bia)
    await _set_status(client, bia, game, "playing")
    await _change(db_session, bia, private_profile=True, hide_library=True)
    assert len(await _get(client, ana, "/friends/playing")) == 1
    assert await _get(client, stranger, "/friends/playing") == []


async def test_trending_counts_recent_comments_with_text(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    hot, warm, stale, silent = await _games(client, db_session, 4)
    ana, bia, caio = await _people(client, "ana", "bia", "caio")
    await _review(client, ana, hot, rating=10)
    await _review(client, bia, hot, rating=8)
    await _review(client, bia, warm)
    await _review(client, caio, silent, body=None)
    old = await _review(client, caio, stale)
    review = await db_session.get(Review, uuid.UUID(old))
    review.created_at = datetime.now(UTC) - timedelta(days=8)
    await db_session.flush()

    items = await _get(client, ana, "/games/trending")
    assert [(i["game"]["id"], i["comment_count"]) for i in items] == [(hot, 2), (warm, 1)]
    assert items[0]["game_rating"]["user_average"] == 9
    assert len(await _get(client, ana, "/games/trending", days=30)) == 3
    assert len(await _get(client, ana, "/games/trending", limit=1)) == 1

    # entre amigos: só os comentários dos amigos (nem os da própria pessoa)
    await _befriend(client, ana, bia)
    items = await _get(client, ana, "/games/trending", scope="friends")
    assert {(i["game"]["id"], i["comment_count"]) for i in items} == {(hot, 1), (warm, 1)}


async def test_trending_ignores_hidden_and_banned_authors(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    hidden_game, banned_game = await _games(client, db_session, 2)
    ana, hidden, banned = await _people(client, "ana", "escondida", "banido")
    await _review(client, hidden, hidden_game)
    await _review(client, banned, banned_game)
    await _change(db_session, hidden, private_profile=True, hide_game_comments=True)
    await _change(db_session, banned, is_active=False)
    assert await _get(client, ana, "/games/trending") == []

    await _befriend(client, ana, hidden)
    assert [i["game"]["id"] for i in await _get(client, ana, "/games/trending")] == [hidden_game]


async def test_suggestions_are_friends_of_friends(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    ana, bia, caio, two, one, asked, private, banned = await _people(
        client, "ana", "bia", "caio", "dois", "unico", "pedido", "privado", "banido"
    )
    await _befriend(client, ana, bia)
    await _befriend(client, caio, ana)
    await _befriend(client, bia, caio)  # já é amigo de ana: não é sugestão
    await _befriend(client, bia, two)
    await _befriend(client, two, caio)
    for other in (one, asked, private, banned):
        await _befriend(client, bia, other)
    await _request(client, asked, ana)
    await _change(db_session, private, private_profile=True)
    await _change(db_session, banned, is_active=False)

    items = await _get(client, ana, "/friends/suggestions")
    assert [(i["kind"], i["user"]["username"], i["mutual_count"]) for i in items] == [
        ("friend", "dois", 2),
        ("friend", "unico", 1),
    ]
    assert len(await _get(client, ana, "/friends/suggestions", limit=1)) == 1


async def test_suggestions_include_experts_who_reviewed_my_games(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    mine, other = await _games(client, db_session, 2)
    ana, expert, unrelated = await _people(client, "ana", "critica", "outra")
    for person, game in ((expert, mine), (unrelated, other)):
        await make_expert(db_session, person["id"])
        await _review(client, person, game)
    await _set_status(client, ana, mine, "completed")

    (item,) = await _get(client, ana, "/friends/suggestions")
    assert (item["kind"], item["user"]["username"], item["shared_games"]) == (
        "expert",
        "critica",
        1,
    )
    # quem já é seguido deixa de ser sugerido
    resp = await client.post(f"{API}/users/{expert['id']}/follow", headers=ana["headers"])
    assert resp.status_code in (200, 201, 204), resp.text
    assert await _get(client, ana, "/friends/suggestions") == []


async def test_incoming_request_tells_how_many_friends_in_common(client: AsyncClient) -> None:
    ana, bia, caio = await _people(client, "ana", "bia", "caio")
    await _befriend(client, ana, bia)
    await _befriend(client, caio, bia)
    await _request(client, caio, ana)

    (incoming,) = await _get(client, ana, "/friends/requests")
    assert incoming["mutual_count"] == 1
    # quem enviou não recebe a contagem (não revela os amigos do outro)
    (outgoing,) = await _get(client, caio, "/friends/requests")
    assert outgoing["mutual_count"] is None


async def test_feed_scope_filters_friends_and_experts(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    (game,) = await _games(client, db_session)
    ana, bia, expert, stranger = await _people(client, "ana", "bia", "critica", "estranho")
    await _befriend(client, ana, bia)
    await make_expert(db_session, expert["id"])
    ids = {p["username"]: await _review(client, p, game) for p in (bia, expert, stranger)}

    async def shown(**params: object) -> set[str]:
        page = await _get(client, ana, "/feed", seed=3, invites="false", **params)
        return {item["review"]["id"] for item in page["items"]}

    assert await shown() == set(ids.values())
    assert await shown(scope="all") == set(ids.values())
    assert await shown(scope="friends") == {ids["bia"]}
    assert await shown(scope="experts") == {ids["critica"]}

    resp = await client.get(
        f"{API}/feed", params={"seed": 1, "scope": "nada"}, headers=ana["headers"]
    )
    assert resp.status_code == 422


async def test_feed_tells_how_many_found_the_comment_useful(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    (game,) = await _games(client, db_session)
    ana, bia, caio = await _people(client, "ana", "bia", "caio")
    review_id = await _review(client, bia, game)
    for who in (ana, caio):
        resp = await client.post(f"{API}/reviews/{review_id}/like", headers=who["headers"])
        assert resp.status_code in (200, 201, 204), resp.text

    (item,) = (await _get(client, ana, "/feed", seed=1, invites="false"))["items"]
    assert (item["review"]["like_count"], item["review"]["liked_by_me"]) == (2, True)


async def test_game_friends_tells_who_finished_the_game(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    (game,) = await _games(client, db_session)
    ana, bia, caio = await _people(client, "ana", "bia", "caio")
    await _befriend(client, ana, bia)
    await _befriend(client, ana, caio)
    await _set_status(client, bia, game, "completed")
    await _set_status(client, caio, game, "playing")

    summary = await _get(client, ana, f"/games/{game}/friends")
    assert summary["friend_count"] == 2
    assert summary["completed_count"] == 1
    assert [f["username"] for f in summary["completed_by"]] == ["bia"]


async def test_game_friends_full_list_has_status_and_rating(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    (game,) = await _games(client, db_session)
    ana, *friends = await _people(client, "ana", "bia", "caio", "davi", "enzo")
    for friend in friends:
        await _befriend(client, ana, friend)
        await _set_status(client, friend, game, "playing")
    await _review(client, friends[0], game)

    short = await _get(client, ana, f"/games/{game}/friends")
    assert len(short["friends"]) == 3
    full = await _get(client, ana, f"/games/{game}/friends", limit=50)
    by_name = {f["username"]: f for f in full["friends"]}
    assert set(by_name) == {"bia", "caio", "davi", "enzo"}
    assert by_name["bia"]["status"] == "playing"
    assert by_name["bia"]["rating"] is not None
    assert by_name["caio"]["rating"] is None


async def test_game_friends_ignores_who_only_wants_to_play(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    (game,) = await _games(client, db_session)
    ana, bia, caio = await _people(client, "ana", "bia", "caio")
    await _befriend(client, ana, bia)
    await _befriend(client, ana, caio)
    await _set_status(client, bia, game, "plan_to_play")
    await _set_status(client, caio, game, "plan_to_play")
    await _review(client, caio, game)

    summary = await _get(client, ana, f"/games/{game}/friends")
    assert [f["username"] for f in summary["friends"]] == ["caio"]
    assert summary["friend_count"] == 1
