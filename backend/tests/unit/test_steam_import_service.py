"""Importação de jogo da Steam: link → rascunho do formulário (sem rede, Steam falsa)."""

from datetime import date
from unittest.mock import AsyncMock, MagicMock

import pytest

from app.domain.interfaces.steam_store import AbstractSteamStore, SteamUnavailableError
from app.domain.schemas.game import MAX_SCREENSHOTS
from app.infrastructure.exceptions import BadRequestError, ConflictError, NotFoundError
from app.services.steam_import_service import SteamImportService, parse_steam_app_id

HADES = 1145360
CDN = "https://shared.fastly.steamstatic.com/store_item_assets/"

# Formato real de IStoreBrowseService/GetItems e appdetails (Hades, 2026-12)
HADES_ITEM = {
    "success": 1,
    "type": 0,
    "appid": HADES,
    "name": "Hades™",
    "assets": {
        "asset_url_format": "steam/apps/1145360/${FILENAME}?t=1758127023",
        "header": "header.jpg",
        "library_capsule": "library_600x900.jpg",
    },
    "basic_info": {
        "short_description": "Desafie o deus dos mortos &quot;Hades&quot;  neste roguelike.",
        "developers": [{"name": "Supergiant Games"}],
    },
    "release": {"steam_release_date": 1600353507},
}


def _shot(i: int) -> dict:
    base = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/ss_"
    return {
        "id": i,
        "path_thumbnail": f"{base}{i}.600x338.jpg?t=1",
        "path_full": f"{base}{i}.1920x1080.jpg?t=1",
    }


HADES_DETAILS = {
    "type": "game",
    "genres": [{"description": "Ação"}, {"description": "Indie"}, {"description": "RPG"}],
    "screenshots": [_shot(i) for i in range(25)],
}


class FakeSteamStore(AbstractSteamStore):
    def __init__(
        self,
        item: dict | None = HADES_ITEM,
        details: dict | None = HADES_DETAILS,
        down: bool = False,
    ) -> None:
        self.item, self.details, self.down = item, details, down

    async def get_item(self, app_id: int) -> dict | None:
        if self.down:
            raise SteamUnavailableError()
        return self.item

    async def get_details(self, app_id: int) -> dict | None:
        if self.down:
            raise SteamUnavailableError()
        return self.details


def _games(by_steam: object = None, by_title: object = None) -> AsyncMock:
    repo = AsyncMock()
    repo.get_by_steam_app_id.return_value = by_steam
    repo.get_by_title.return_value = by_title
    return repo


@pytest.mark.parametrize(
    "value",
    [
        "https://store.steampowered.com/app/1145360/Hades/",
        "store.steampowered.com/app/1145360",
        "https://store.steampowered.com/app/1145360/Hades/?l=english&curator=1",
        "https://store.steampowered.com/agecheck/app/1145360/",
        "https://steamcommunity.com/app/1145360/reviews/",
        "  1145360  ",
    ],
)
def test_parse_steam_app_id_accepts_links_and_numbers(value: str) -> None:
    assert parse_steam_app_id(value) == HADES


@pytest.mark.parametrize(
    "value", ["", "https://google.com", "store.steampowered.com/search?q=hades", "0"]
)
def test_parse_steam_app_id_rejects_other_text(value: str) -> None:
    with pytest.raises(BadRequestError):
        parse_steam_app_id(value)


async def test_draft_is_filled_from_steam() -> None:
    draft = await SteamImportService(FakeSteamStore(), _games()).import_draft(
        "https://store.steampowered.com/app/1145360/Hades/"
    )
    assert draft.steam_app_id == HADES
    assert draft.title == "Hades"
    assert draft.genre == "Ação, Indie, RPG"
    assert draft.platforms == ["steam"]  # veio da Steam: já marca a loja no filtro
    assert draft.developer == "Supergiant Games"
    assert draft.release_date == date(2020, 9, 17)
    assert draft.description == 'Desafie o deus dos mortos "Hades" neste roguelike.'
    assert draft.cover_image_url == CDN + "steam/apps/1145360/library_600x900.jpg?t=1758127023"
    assert len(draft.screenshots) == MAX_SCREENSHOTS
    assert draft.screenshots[0].endswith("ss_0.1920x1080.jpg")


async def test_cover_falls_back_to_header_and_genre_fits_column() -> None:
    item = {**HADES_ITEM, "assets": {**HADES_ITEM["assets"], "library_capsule": None}}
    details = {**HADES_DETAILS, "genres": [{"description": "G" * 60} for _ in range(3)]}
    draft = await SteamImportService(FakeSteamStore(item, details), _games()).import_draft(
        str(HADES)
    )
    assert draft.cover_image_url and draft.cover_image_url.endswith("header.jpg?t=1758127023")
    assert draft.genre == "G" * 60


async def test_missing_details_still_returns_draft() -> None:
    draft = await SteamImportService(FakeSteamStore(details=None), _games()).import_draft(
        str(HADES)
    )
    assert draft.title == "Hades"
    assert draft.genre is None and draft.screenshots == []


@pytest.mark.parametrize(
    "item",
    [None, {"success": 15, "appid": 0, "name": ""}, {**HADES_ITEM, "type": 4}],
)
async def test_unknown_or_non_game_app_is_not_found(item: dict | None) -> None:
    with pytest.raises(NotFoundError):
        await SteamImportService(FakeSteamStore(item=item), _games()).import_draft(str(HADES))


async def test_steam_down_is_a_clear_error() -> None:
    with pytest.raises(BadRequestError, match="Steam"):
        await SteamImportService(FakeSteamStore(down=True), _games()).import_draft(str(HADES))


async def test_already_imported_game_conflicts() -> None:
    with pytest.raises(ConflictError):
        await SteamImportService(FakeSteamStore(), _games(by_steam=MagicMock())).import_draft(
            str(HADES)
        )


async def test_same_title_without_steam_id_conflicts() -> None:
    games = _games(by_title=MagicMock())
    with pytest.raises(ConflictError):
        await SteamImportService(FakeSteamStore(), games).import_draft(str(HADES))
    games.get_by_title.assert_awaited_with("Hades")
