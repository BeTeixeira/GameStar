"""Plataformas do jogo (filtro em duas etapas: grupo e plataforma) e a tradução do IGDB."""

from typing import Any

import pytest

from app.domain.game_platforms import PLATFORM_GROUPS, check_platforms
from app.services.igdb_platforms import platforms_from_igdb

STEAM, GOG, EPIC = 1, 5, 26


def _game(platforms: list[dict[str, Any]], stores: tuple[int, ...] = ()) -> dict[str, Any]:
    return {
        "platforms": platforms,
        "external_games": [{"uid": "1", "external_game_source": store} for store in stores],
    }


def test_every_platform_has_one_group() -> None:
    codes = [code for group in PLATFORM_GROUPS for code, _ in group.platforms]
    assert len(codes) == len(set(codes))
    assert [group.code for group in PLATFORM_GROUPS] == ["pc", "console", "mobile"]


def test_check_platforms_keeps_the_list_order() -> None:
    assert check_platforms(["switch", "steam", "xbox"]) == ["steam", "xbox", "switch"]
    assert check_platforms(None) == []


@pytest.mark.parametrize("values", [["steam", "steam"], ["stadia"], ["PC"]])
def test_check_platforms_refuses(values: list[str]) -> None:
    with pytest.raises(ValueError):
        check_platforms(values)


def test_pc_stores_come_from_the_external_ids() -> None:
    game = _game([{"id": 6}, {"id": 48, "platform_family": 1}], stores=(STEAM, GOG, EPIC))
    assert platforms_from_igdb(game) == ["steam", "epic", "gog", "playstation"]


def test_pc_without_a_known_store_is_other_pc_store() -> None:
    assert platforms_from_igdb(_game([{"id": 6}, {"id": 14}])) == ["pc-outras"]


def test_store_without_the_pc_platform_still_counts() -> None:
    assert platforms_from_igdb(_game([], stores=(STEAM,))) == ["steam"]


def test_consoles_by_family_and_by_platform() -> None:
    game = _game(
        [
            {"id": 167, "platform_family": 1},  # PS5
            {"id": 38, "platform_family": 1},  # PSP
            {"id": 169, "platform_family": 2},  # Xbox Series
            {"id": 130, "platform_family": 5},  # Switch
            {"id": 508, "platform_family": 5},  # Switch 2
            {"id": 20, "platform_family": 5},  # DS
            {"id": 37, "platform_family": 5},  # 3DS
            {"id": 41, "platform_family": 5},  # Wii U
            {"id": 21, "platform_family": 5},  # GameCube
            {"id": 34},  # Android
            {"id": 39},  # iOS
        ]
    )
    assert platforms_from_igdb(game) == [
        "playstation",
        "xbox",
        "switch",
        "ds",
        "wii",
        "nintendo-classico",
        "android",
        "ios",
    ]


def test_unknown_or_missing_data_is_ignored() -> None:
    assert platforms_from_igdb({}) == []
    assert platforms_from_igdb(_game([{"id": 999999}, {"name": "sem id"}, "PC"])) == []  # type: ignore[list-item]
