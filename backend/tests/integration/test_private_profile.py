"""Perfil privado: quem não é amigo não vê a bio nem os comentários do perfil.

Com "esconder também meus comentários nas páginas de jogos" (só vale com o perfil
privado ligado), os comentários somem da página do jogo, do feed e do link direto
para quem não é amigo. A nota continua contando na média do jogo. O próprio dono,
os amigos e admin/moderador continuam vendo tudo. Conta especialista é sempre pública.
"""

import uuid

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.integration.helpers import (
    API,
    create_game,
    make_admin,
    make_expert,
    make_moderator,
    register_and_login,
)

Headers = dict[str, str]


async def _user(client: AsyncClient) -> tuple[str, str, Headers]:
    """Usuário novo: (id, username, headers)."""
    username = f"u_{uuid.uuid4().hex[:8]}"
    user_id, headers = await register_and_login(client, username)
    return user_id, username, headers


User = tuple[str, str, Headers]


async def _befriend(client: AsyncClient, a: User, b: User) -> None:
    resp = await client.post(f"{API}/friends/requests", json={"username": b[1]}, headers=a[2])
    assert resp.status_code == 201, resp.text
    resp = await client.post(f"{API}/friends/requests/{resp.json()['id']}/accept", headers=b[2])
    assert resp.status_code == 200, resp.text


async def _settings(client: AsyncClient, headers: Headers, **fields: object) -> dict:
    resp = await client.patch(f"{API}/users/me", json=fields, headers=headers)
    assert resp.status_code == 200, resp.text
    return resp.json()


async def _game(client: AsyncClient, db_session: AsyncSession) -> str:
    admin_id, admin_headers = await register_and_login(client)
    await make_admin(db_session, admin_id)
    return await create_game(client, admin_headers, title=f"Jogo {uuid.uuid4().hex[:6]}")


async def _review(client: AsyncClient, headers: Headers, game_id: str, rating: int = 8) -> str:
    resp = await client.post(
        f"{API}/reviews",
        json={"game_id": game_id, "rating": rating, "body": "Comentário de teste"},
        headers=headers,
    )
    assert resp.status_code == 201, resp.text
    return resp.json()["id"]


async def _game_review_ids(client: AsyncClient, game_id: str, headers: Headers | None) -> list[str]:
    resp = await client.get(f"{API}/reviews/game/{game_id}", headers=headers or {})
    assert resp.status_code == 200, resp.text
    return [r["id"] for r in resp.json()]


class _Cast:
    """Dono do perfil privado, um amigo, um estranho e um moderador."""

    def __init__(self) -> None:
        self.owner: tuple[str, str, Headers]
        self.friend: tuple[str, str, Headers]
        self.stranger: tuple[str, str, Headers]
        self.moderator: tuple[str, str, Headers]


async def _cast(client: AsyncClient, db_session: AsyncSession) -> _Cast:
    cast = _Cast()
    cast.owner = await _user(client)
    cast.friend = await _user(client)
    cast.stranger = await _user(client)
    cast.moderator = await _user(client)
    await make_moderator(db_session, cast.moderator[0])
    await _befriend(client, cast.owner, cast.friend)
    return cast


# ── Preferências ──────────────────────────────────────────


async def test_hide_game_comments_is_saved_and_starts_off(client: AsyncClient) -> None:
    _, _, headers = await _user(client)
    me = (await client.get(f"{API}/users/me", headers=headers)).json()
    assert me["private_profile"] is False and me["hide_game_comments"] is False

    me = await _settings(client, headers, private_profile=True, hide_game_comments=True)
    assert me["private_profile"] is True and me["hide_game_comments"] is True


# ── Perfil (bio) ──────────────────────────────────────────


async def test_private_profile_hides_bio_from_stranger_only(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    cast = await _cast(client, db_session)
    await _settings(client, cast.owner[2], bio="Minha bio secreta", private_profile=True)
    url = f"{API}/users/{cast.owner[0]}/profile"

    stranger_view = (await client.get(url, headers=cast.stranger[2])).json()
    assert stranger_view["bio"] is None
    assert stranger_view["content_hidden"] is True
    # o que continua aparecendo para todos
    assert stranger_view["username"] == cast.owner[1]
    assert "avatar_url" in stranger_view and "banner_url" in stranger_view

    for viewer in (cast.owner, cast.friend, cast.moderator):
        view = (await client.get(url, headers=viewer[2])).json()
        assert view["bio"] == "Minha bio secreta", viewer
        assert view["content_hidden"] is False


async def test_public_profile_shows_bio_to_everyone(client: AsyncClient) -> None:
    owner = await _user(client)
    stranger = await _user(client)
    await _settings(client, owner[2], bio="Bio aberta")

    view = (await client.get(f"{API}/users/{owner[0]}/profile", headers=stranger[2])).json()
    assert view["bio"] == "Bio aberta" and view["content_hidden"] is False


async def test_expert_profile_is_always_public(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    owner = await _user(client)
    stranger = await _user(client)
    await _settings(client, owner[2], bio="Bio de especialista", private_profile=True)
    await make_expert(db_session, owner[0])

    view = (await client.get(f"{API}/users/{owner[0]}/profile", headers=stranger[2])).json()
    assert view["bio"] == "Bio de especialista" and view["content_hidden"] is False
    resp = await client.get(f"{API}/reviews/user/{owner[0]}", headers=stranger[2])
    assert resp.status_code == 200


async def test_badges_stay_visible_on_private_profile(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    cast = await _cast(client, db_session)
    await _settings(client, cast.owner[2], private_profile=True)

    resp = await client.get(f"{API}/badges/users/{cast.owner[0]}", headers=cast.stranger[2])
    assert resp.status_code == 200


# ── Comentários no perfil ─────────────────────────────────


async def test_profile_comments_are_blocked_for_stranger_and_visitor(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    cast = await _cast(client, db_session)
    game_id = await _game(client, db_session)
    review_id = await _review(client, cast.owner[2], game_id)
    await _settings(client, cast.owner[2], private_profile=True)
    url = f"{API}/reviews/user/{cast.owner[0]}"

    for headers in (cast.stranger[2], {}):
        resp = await client.get(url, headers=headers)
        assert resp.status_code == 403
        assert resp.json()["detail"] == "This profile is private."

    for viewer in (cast.owner, cast.friend, cast.moderator):
        resp = await client.get(url, headers=viewer[2])
        assert resp.status_code == 200, viewer
        assert [r["id"] for r in resp.json()] == [review_id]


async def test_private_profile_alone_keeps_game_comments_public(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    cast = await _cast(client, db_session)
    game_id = await _game(client, db_session)
    review_id = await _review(client, cast.owner[2], game_id)
    await _settings(client, cast.owner[2], private_profile=True)

    assert review_id in await _game_review_ids(client, game_id, cast.stranger[2])
    assert review_id in await _game_review_ids(client, game_id, None)


# ── Comentários nas páginas de jogos ──────────────────────


async def test_hidden_game_comments_only_reach_owner_friends_and_moderators(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    cast = await _cast(client, db_session)
    game_id = await _game(client, db_session)
    hidden_id = await _review(client, cast.owner[2], game_id)
    other_id = await _review(client, cast.stranger[2], game_id)
    await _settings(client, cast.owner[2], private_profile=True, hide_game_comments=True)

    assert await _game_review_ids(client, game_id, cast.stranger[2]) == [other_id]
    assert await _game_review_ids(client, game_id, None) == [other_id]
    for viewer in (cast.owner, cast.friend, cast.moderator):
        assert hidden_id in await _game_review_ids(client, game_id, viewer[2]), viewer

    # ordenação por "mais úteis" e paginação também respeitam o filtro
    resp = await client.get(
        f"{API}/reviews/game/{game_id}",
        params={"sort": "useful", "limit": 1},
        headers=cast.stranger[2],
    )
    assert [r["id"] for r in resp.json()] == [other_id]


async def test_hide_game_comments_needs_private_profile(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    cast = await _cast(client, db_session)
    game_id = await _game(client, db_session)
    review_id = await _review(client, cast.owner[2], game_id)
    await _settings(client, cast.owner[2], private_profile=False, hide_game_comments=True)

    assert review_id in await _game_review_ids(client, game_id, cast.stranger[2])


async def test_hidden_comment_link_returns_404_for_stranger(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    cast = await _cast(client, db_session)
    game_id = await _game(client, db_session)
    review_id = await _review(client, cast.owner[2], game_id)
    await _settings(client, cast.owner[2], private_profile=True, hide_game_comments=True)
    url = f"{API}/reviews/{review_id}"

    assert (await client.get(url, headers=cast.stranger[2])).status_code == 404
    assert (await client.get(url)).status_code == 404
    assert (await client.get(url, headers=cast.friend[2])).status_code == 200


async def test_hidden_comment_leaves_strangers_feed(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    cast = await _cast(client, db_session)
    game_id = await _game(client, db_session)
    review_id = await _review(client, cast.owner[2], game_id)
    await _settings(client, cast.owner[2], private_profile=True, hide_game_comments=True)

    async def feed_ids(headers: Headers) -> list[str]:
        resp = await client.get(f"{API}/feed", params={"seed": 1}, headers=headers)
        assert resp.status_code == 200, resp.text
        return [i["review"]["id"] for i in resp.json()["items"] if i["kind"] == "review"]

    assert review_id not in await feed_ids(cast.stranger[2])
    assert review_id in await feed_ids(cast.friend[2])


async def test_hidden_comment_rating_still_counts_for_the_game(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    cast = await _cast(client, db_session)
    game_id = await _game(client, db_session)
    await _review(client, cast.owner[2], game_id, rating=10)
    await _review(client, cast.stranger[2], game_id, rating=4)
    await _settings(client, cast.owner[2], private_profile=True, hide_game_comments=True)

    resp = await client.get(f"{API}/reviews/game/{game_id}/ratings")
    assert resp.status_code == 200, resp.text
    assert sorted(r["rating"] for r in resp.json()) == [4, 10]
    # só a nota: nada que identifique quem escreveu
    assert all(set(r) == {"rating", "is_expert"} for r in resp.json())


# ── Listas de perfis ──────────────────────────────────────


async def test_expert_followers_list_hides_private_bios(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    expert = await _user(client)
    await make_expert(db_session, expert[0])
    fan = await _user(client)
    await _settings(client, fan[2], bio="Bio do fã", private_profile=True)
    resp = await client.post(f"{API}/users/{expert[0]}/follow", headers=fan[2])
    assert resp.status_code == 200, resp.text

    resp = await client.get(f"{API}/users/me/followers", headers=expert[2])
    assert resp.status_code == 200, resp.text
    [follower] = resp.json()
    assert follower["bio"] is None and follower["content_hidden"] is True
