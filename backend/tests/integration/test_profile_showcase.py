"""Vitrine do perfil: até 3 jogos em destaque e as listas de jogos (Jogando, Zerados...)
vistas por outras pessoas. "Esconder minhas listas" só vale com o perfil privado: quem
não é amigo deixa de ver as listas; o dono, os amigos e admin/moderador continuam vendo."""

import uuid

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.integration.helpers import (
    API,
    create_game,
    make_admin,
    make_moderator,
    register_and_login,
)

Headers = dict[str, str]
User = tuple[str, str, Headers]


async def _user(client: AsyncClient) -> User:
    username = f"u_{uuid.uuid4().hex[:8]}"
    user_id, headers = await register_and_login(client, username)
    return user_id, username, headers


async def _befriend(client: AsyncClient, a: User, b: User) -> None:
    resp = await client.post(f"{API}/friends/requests", json={"username": b[1]}, headers=a[2])
    assert resp.status_code == 201, resp.text
    resp = await client.post(f"{API}/friends/requests/{resp.json()['id']}/accept", headers=b[2])
    assert resp.status_code == 200, resp.text


async def _games(client: AsyncClient, db_session: AsyncSession, count: int) -> list[str]:
    admin_id, admin_headers = await register_and_login(client)
    await make_admin(db_session, admin_id)
    return [
        await create_game(client, admin_headers, title=f"Jogo {uuid.uuid4().hex[:6]}")
        for _ in range(count)
    ]


async def _settings(client: AsyncClient, headers: Headers, **fields: object) -> dict:
    resp = await client.patch(f"{API}/users/me", json=fields, headers=headers)
    assert resp.status_code == 200, resp.text
    return resp.json()


# ── Jogos em destaque ─────────────────────────────────────


async def test_featured_games_start_empty_and_keep_order(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    owner, viewer = await _user(client), await _user(client)
    a, b, c = await _games(client, db_session, 3)

    me = (await client.get(f"{API}/users/me", headers=owner[2])).json()
    assert me["featured_game_ids"] == []

    resp = await client.put(
        f"{API}/users/me/featured", json={"game_ids": [c, a, b]}, headers=owner[2]
    )

    assert resp.status_code == 200, resp.text
    assert resp.json()["featured_game_ids"] == [c, a, b]
    profile = (await client.get(f"{API}/users/{owner[0]}/profile", headers=viewer[2])).json()
    assert profile["featured_game_ids"] == [c, a, b]


async def test_featured_games_can_be_cleared(client: AsyncClient, db_session: AsyncSession) -> None:
    owner = await _user(client)
    (game,) = await _games(client, db_session, 1)
    await client.put(f"{API}/users/me/featured", json={"game_ids": [game]}, headers=owner[2])

    resp = await client.put(f"{API}/users/me/featured", json={"game_ids": []}, headers=owner[2])

    assert resp.json()["featured_game_ids"] == []


async def test_six_featured_games_are_accepted(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    owner = await _user(client)
    games = await _games(client, db_session, 6)

    resp = await client.put(f"{API}/users/me/featured", json={"game_ids": games}, headers=owner[2])

    assert resp.status_code == 200
    assert resp.json()["featured_game_ids"] == games


async def test_more_than_six_featured_games_is_rejected(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    owner = await _user(client)
    games = await _games(client, db_session, 7)

    resp = await client.put(f"{API}/users/me/featured", json={"game_ids": games}, headers=owner[2])

    assert resp.status_code == 422


async def test_repeated_featured_game_is_rejected(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    owner = await _user(client)
    (game,) = await _games(client, db_session, 1)

    resp = await client.put(
        f"{API}/users/me/featured", json={"game_ids": [game, game]}, headers=owner[2]
    )

    assert resp.status_code == 400


async def test_unknown_featured_game_returns_404(client: AsyncClient) -> None:
    owner = await _user(client)

    resp = await client.put(
        f"{API}/users/me/featured", json={"game_ids": [str(uuid.uuid4())]}, headers=owner[2]
    )

    assert resp.status_code == 404


# ── Listas de outra pessoa ────────────────────────────────


async def test_anyone_sees_lists_of_public_profile(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    owner, viewer = await _user(client), await _user(client)
    a, b = await _games(client, db_session, 2)
    await client.put(f"{API}/library/{a}", json={"status": "playing"}, headers=owner[2])
    await client.put(f"{API}/library/{b}", json={"status": "disliked"}, headers=owner[2])

    resp = await client.get(f"{API}/library/users/{owner[0]}", headers=viewer[2])

    assert resp.status_code == 200, resp.text
    assert {(e["game_id"], e["status"]) for e in resp.json()} == {
        (a, "playing"),
        (b, "disliked"),
    }


async def test_lists_of_unknown_user_returns_404(client: AsyncClient) -> None:
    viewer = await _user(client)

    resp = await client.get(f"{API}/library/users/{uuid.uuid4()}", headers=viewer[2])

    assert resp.status_code == 404


async def test_hide_library_is_saved_and_starts_off(client: AsyncClient) -> None:
    owner = await _user(client)

    me = (await client.get(f"{API}/users/me", headers=owner[2])).json()
    assert me["hide_library"] is False

    me = await _settings(client, owner[2], private_profile=True, hide_library=True)
    assert me["hide_library"] is True


async def test_hidden_lists_only_for_strangers(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    owner, friend, stranger, moderator = [await _user(client) for _ in range(4)]
    await make_moderator(db_session, moderator[0])
    await _befriend(client, owner, friend)
    (game,) = await _games(client, db_session, 1)
    await client.put(f"{API}/library/{game}", json={"status": "completed"}, headers=owner[2])
    await _settings(client, owner[2], private_profile=True, hide_library=True)

    for who, expected in ((stranger, 403), (friend, 200), (moderator, 200), (owner, 200)):
        resp = await client.get(f"{API}/library/users/{owner[0]}", headers=who[2])
        assert resp.status_code == expected, (who[1], resp.text)

    stranger_view = (
        await client.get(f"{API}/users/{owner[0]}/profile", headers=stranger[2])
    ).json()
    friend_view = (await client.get(f"{API}/users/{owner[0]}/profile", headers=friend[2])).json()
    assert stranger_view["library_hidden"] is True
    assert friend_view["library_hidden"] is False


async def test_hide_library_needs_private_profile(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    owner, stranger = await _user(client), await _user(client)
    await _settings(client, owner[2], private_profile=False, hide_library=True)

    resp = await client.get(f"{API}/library/users/{owner[0]}", headers=stranger[2])
    profile = (await client.get(f"{API}/users/{owner[0]}/profile", headers=stranger[2])).json()

    assert resp.status_code == 200
    assert profile["library_hidden"] is False
