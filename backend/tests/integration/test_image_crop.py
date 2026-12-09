"""Enquadramento da foto e do fundo do perfil (posição e zoom guardados, imagem intacta)."""

from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from tests.integration.helpers import API, create_game, make_admin, register_and_login

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64


async def test_crop_is_saved_and_shown_on_public_profile(client: AsyncClient) -> None:
    _, headers = await register_and_login(client, "enquadra_a")
    _, other = await register_and_login(client, "enquadra_b")

    resp = await client.get(f"{API}/users/me", headers=headers)
    assert resp.json()["avatar_crop"] is None and resp.json()["banner_crop"] is None

    crop = {"x": 0.25, "y": -0.5, "zoom": 1.8}
    resp = await client.patch(
        f"{API}/users/me",
        json={"avatar_crop": crop, "banner_crop": {"x": 0, "y": 0.1, "zoom": 0.6}},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    me = resp.json()
    assert me["avatar_crop"] == crop
    assert me["banner_crop"] == {"x": 0, "y": 0.1, "zoom": 0.6}

    resp = await client.get(f"{API}/users/{me['id']}/profile", headers=other)
    assert resp.json()["avatar_crop"] == crop
    assert resp.json()["banner_crop"]["zoom"] == 0.6

    # null volta ao enquadramento padrão
    resp = await client.patch(f"{API}/users/me", json={"avatar_crop": None}, headers=headers)
    assert resp.json()["avatar_crop"] is None
    assert resp.json()["banner_crop"] is not None


async def test_crop_limits(client: AsyncClient) -> None:
    _, headers = await register_and_login(client, "enquadra_c")
    for bad in (
        {"x": 1.5, "y": 0, "zoom": 1},
        {"x": 0, "y": -2, "zoom": 1},
        {"x": 0, "y": 0, "zoom": 0.05},
        {"x": 0, "y": 0, "zoom": 9},
        {"x": 0, "y": 0},
    ):
        resp = await client.patch(f"{API}/users/me", json={"avatar_crop": bad}, headers=headers)
        assert resp.status_code == 422, bad


async def test_new_image_resets_its_crop(client: AsyncClient) -> None:
    _, headers = await register_and_login(client, "enquadra_d")
    crop = {"x": 0.1, "y": 0.1, "zoom": 2}
    await client.patch(
        f"{API}/users/me", json={"avatar_crop": crop, "banner_crop": crop}, headers=headers
    )

    resp = await client.put(
        f"{API}/users/me/avatar", files={"file": ("a.png", PNG, "image/png")}, headers=headers
    )
    assert resp.status_code == 200, resp.text
    # enquadramento da foto antiga não serve para a nova; o do fundo continua
    assert resp.json()["avatar_crop"] is None
    assert resp.json()["banner_crop"] == crop

    resp = await client.delete(f"{API}/users/me/banner", headers=headers)
    assert resp.json()["banner_crop"] is None


async def test_crop_goes_with_the_avatar_in_friends_and_reviews(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    admin_id, admin = await register_and_login(client, "enquadra_admin")
    await make_admin(db_session, admin_id)
    game_id = await create_game(client, admin)
    _, ana = await register_and_login(client, "enquadra_ana")
    _, beto = await register_and_login(client, "enquadra_beto")
    crop = {"x": -0.3, "y": 0.2, "zoom": 1.5}
    await client.patch(f"{API}/users/me", json={"avatar_crop": crop}, headers=ana)

    resp = await client.post(
        f"{API}/reviews", json={"game_id": game_id, "rating": 8, "body": "bom"}, headers=ana
    )
    assert resp.json()["avatar_crop"] == crop
    resp = await client.get(f"{API}/reviews/game/{game_id}", headers=beto)
    assert resp.json()[0]["avatar_crop"] == crop

    resp = await client.post(
        f"{API}/friends/requests", json={"username": "enquadra_ana"}, headers=beto
    )
    assert resp.json()["user"]["avatar_crop"] == crop
