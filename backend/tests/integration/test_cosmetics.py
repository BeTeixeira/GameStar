"""Personalização do perfil: temas, bordas, estilos de nome e combos (resgate grátis na fase
de testes) e o que está equipado, visível no próprio perfil e no perfil público."""

from httpx import AsyncClient

from tests.integration.helpers import API, register_and_login

FREE_THEME = "claro"
STORE_THEME = "neon"
STORE_BORDER = "fogo"
STORE_NAME = "sci-fi"

NO_EQUIP = {"theme_id": None, "border_id": None, "name_style_id": None}


async def _redeem(client: AsyncClient, headers: dict[str, str], kind: str, item_id: str) -> None:
    resp = await client.post(f"{API}/cosmetics/{kind}/{item_id}/redeem", headers=headers)
    assert resp.status_code == 201, resp.text


async def test_new_account_owns_nothing_and_uses_defaults(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)

    resp = await client.get(f"{API}/cosmetics/me", headers=headers)

    assert resp.status_code == 200
    assert resp.json() == {"owned": [], "equipped": NO_EQUIP}


async def test_redeem_adds_item_to_collection(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)

    await _redeem(client, headers, "theme", STORE_THEME)

    owned = (await client.get(f"{API}/cosmetics/me", headers=headers)).json()["owned"]
    assert [(o["kind"], o["item_id"]) for o in owned] == [("theme", STORE_THEME)]


async def test_redeeming_twice_conflicts(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)
    await _redeem(client, headers, "border", STORE_BORDER)

    resp = await client.post(f"{API}/cosmetics/border/{STORE_BORDER}/redeem", headers=headers)

    assert resp.status_code == 409


async def test_free_items_need_no_redeem(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)

    resp = await client.post(f"{API}/cosmetics/theme/{FREE_THEME}/redeem", headers=headers)

    assert resp.status_code == 409


async def test_unknown_item_or_kind_returns_404(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)

    unknown_item = await client.post(f"{API}/cosmetics/theme/nao_existe/redeem", headers=headers)
    unknown_kind = await client.post(f"{API}/cosmetics/chapeu/fogo/redeem", headers=headers)

    assert unknown_item.status_code == 404
    assert unknown_kind.status_code == 404


async def test_combo_grants_its_border_and_name_style(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)

    await _redeem(client, headers, "combo", "inferno")

    owned = (await client.get(f"{API}/cosmetics/me", headers=headers)).json()["owned"]
    assert {(o["kind"], o["item_id"]) for o in owned} == {
        ("combo", "inferno"),
        ("border", "fogo"),
        ("name", "combo-inferno"),
    }


async def test_combo_keeps_parts_already_owned(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)
    await _redeem(client, headers, "border", "gelo")

    await _redeem(client, headers, "combo", "geada")

    owned = (await client.get(f"{API}/cosmetics/me", headers=headers)).json()["owned"]
    pairs = [(o["kind"], o["item_id"]) for o in owned]
    assert pairs.count(("border", "gelo")) == 1
    assert ("name", "gelo-derretendo") in pairs


async def test_equip_owned_and_free_items(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)
    await _redeem(client, headers, "border", STORE_BORDER)
    await _redeem(client, headers, "name", STORE_NAME)
    chosen = {"theme_id": FREE_THEME, "border_id": STORE_BORDER, "name_style_id": STORE_NAME}

    resp = await client.put(f"{API}/cosmetics/me/equipped", json=chosen, headers=headers)

    assert resp.status_code == 200, resp.text
    assert resp.json()["equipped"] == chosen
    me = (await client.get(f"{API}/users/me", headers=headers)).json()
    assert (me["theme_id"], me["border_id"], me["name_style_id"]) == (
        FREE_THEME,
        STORE_BORDER,
        STORE_NAME,
    )


async def test_equipping_item_not_owned_is_rejected(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)

    resp = await client.put(
        f"{API}/cosmetics/me/equipped", json={**NO_EQUIP, "theme_id": STORE_THEME}, headers=headers
    )

    assert resp.status_code == 400


async def test_equipping_unknown_item_is_rejected(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)

    resp = await client.put(
        f"{API}/cosmetics/me/equipped",
        json={**NO_EQUIP, "border_id": "nao_existe"},
        headers=headers,
    )

    assert resp.status_code == 400


async def test_null_goes_back_to_default(client: AsyncClient) -> None:
    _, headers = await register_and_login(client)
    await client.put(
        f"{API}/cosmetics/me/equipped", json={**NO_EQUIP, "theme_id": FREE_THEME}, headers=headers
    )

    resp = await client.put(f"{API}/cosmetics/me/equipped", json=NO_EQUIP, headers=headers)

    assert resp.json()["equipped"] == NO_EQUIP


async def test_public_profile_shows_what_owner_equipped(client: AsyncClient) -> None:
    owner_id, owner = await register_and_login(client)
    _, viewer = await register_and_login(client)
    await _redeem(client, owner, "combo", "inferno")
    chosen = {"theme_id": "contr", "border_id": "fogo", "name_style_id": "combo-inferno"}
    await client.put(f"{API}/cosmetics/me/equipped", json=chosen, headers=owner)

    profile = (await client.get(f"{API}/users/{owner_id}/profile", headers=viewer)).json()

    assert (profile["theme_id"], profile["border_id"], profile["name_style_id"]) == (
        "contr",
        "fogo",
        "combo-inferno",
    )
