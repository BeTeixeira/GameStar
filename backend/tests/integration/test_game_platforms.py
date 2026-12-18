"""Plataformas do jogo: o admin salva, o catálogo devolve, o app filtra."""

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.integration.helpers import API, make_admin, register_and_login


async def test_platforms_are_saved_and_listed(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    admin_id, headers = await register_and_login(client, "admin_plataformas")
    await make_admin(db_session, admin_id)

    resp = await client.post(
        f"{API}/games",
        json={"title": "Hades", "platforms": ["switch", "steam", "epic"]},
        headers=headers,
    )
    assert resp.status_code == 201, resp.text
    game = resp.json()
    assert game["platforms"] == ["steam", "epic", "switch"]  # na ordem do filtro

    resp = await client.get(f"{API}/games", headers=headers)
    assert [g["platforms"] for g in resp.json() if g["id"] == game["id"]] == [
        ["steam", "epic", "switch"]
    ]

    resp = await client.patch(
        f"{API}/games/{game['id']}", json={"platforms": ["xbox"]}, headers=headers
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["platforms"] == ["xbox"]

    # null limpa
    resp = await client.patch(
        f"{API}/games/{game['id']}", json={"platforms": None}, headers=headers
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["platforms"] == []


async def test_platforms_are_optional(client: AsyncClient, db_session: AsyncSession) -> None:
    admin_id, headers = await register_and_login(client, "admin_sem_plataforma")
    await make_admin(db_session, admin_id)

    resp = await client.post(f"{API}/games", json={"title": "Sem plataforma"}, headers=headers)
    assert resp.status_code == 201, resp.text
    assert resp.json()["platforms"] == []


async def test_unknown_or_repeated_platform_is_rejected(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    admin_id, headers = await register_and_login(client, "admin_plataforma_invalida")
    await make_admin(db_session, admin_id)

    for platforms in (["stadia"], ["steam", "steam"]):
        resp = await client.post(
            f"{API}/games", json={"title": "Jogo", "platforms": platforms}, headers=headers
        )
        assert resp.status_code == 422, (platforms, resp.text)
