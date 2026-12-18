"""Importação de jogo do IGDB: busca e link/número → rascunho do formulário (IGDB falso).

O exemplo segue o formato da documentação do IGDB (api-docs.igdb.com, 2026-12).
Trocar por uma resposta real copiada quando as chaves estiverem configuradas.
"""

from datetime import date
from typing import Any
from unittest.mock import AsyncMock, MagicMock

import pytest

from app.domain.interfaces.igdb_store import AbstractIgdbStore, IgdbUnavailableError
from app.domain.interfaces.steam_store import AbstractSteamStore, SteamUnavailableError
from app.domain.schemas.game import MAX_SCREENSHOTS
from app.infrastructure.exceptions import BadRequestError, ConflictError, NotFoundError
from app.services.igdb_import_service import IgdbImportService, parse_igdb_reference

IMAGES = "https://images.igdb.com/igdb/image/upload"
WITCHER = 1942

WITCHER_GAME: dict[str, Any] = {
    "id": WITCHER,
    "name": "The Witcher® 3: Wild Hunt",
    "slug": "the-witcher-3-wild-hunt",
    "summary": "RPG set in a  &quot;visually stunning&quot; fantasy universe.",
    "first_release_date": 1431993600,  # 2015-05-19
    "game_type": 0,
    "genres": [
        {"id": 12, "name": "Role-playing (RPG)"},
        {"id": 31, "name": "Adventure"},
    ],
    "themes": [
        {"id": 1, "name": "Action"},
        {"id": 17, "name": "Fantasy"},
        {"id": 38, "name": "Open world"},
    ],
    "game_modes": [{"id": 1, "name": "Single player"}],
    "player_perspectives": [{"id": 2, "name": "Third person"}],
    "involved_companies": [
        {"id": 1, "developer": False, "company": {"id": 2, "name": "Bandai Namco"}},
        {"id": 2, "developer": True, "company": {"id": 908, "name": "CD Projekt RED"}},
    ],
    "cover": {"id": 89386, "image_id": "co1wyy"},
    "screenshots": [{"id": i, "image_id": f"sc{i}"} for i in range(25)],
    "platforms": [
        {"id": 6},  # PC
        {"id": 48, "platform_family": 1},  # PS4
        {"id": 49, "platform_family": 2},  # Xbox One
        {"id": 130, "platform_family": 5},  # Switch
    ],
    "external_games": [
        {"id": 1, "uid": "292030", "external_game_source": 1},  # Steam
        {"id": 2, "uid": "1207664663", "external_game_source": 5},  # GOG
    ],
}

STEAM_ITEM = {"basic_info": {"short_description": "Você é Geralt de Rívia, um caçador."}}


class FakeIgdb(AbstractIgdbStore):
    def __init__(self, game: dict[str, Any] | None = WITCHER_GAME, down: bool = False) -> None:
        self.game, self.down = game, down
        self.searched: list[tuple[str, int]] = []

    async def search(
        self, text: str, limit: int, *, detailed: bool = False
    ) -> list[dict[str, Any]]:
        if self.down:
            raise IgdbUnavailableError()
        self.searched.append((text, limit))
        return [
            {
                "id": WITCHER,
                "name": "The Witcher 3: Wild Hunt",
                "first_release_date": 1431993600,
                "cover": {"image_id": "co1wyy"},
                "platforms": [{"abbreviation": "PC"}, {"abbreviation": "PS4"}, {"id": 9}],
            },
            {"id": 7, "name": "Sem capa nem data"},
        ]

    async def get_game(self, igdb_id: int) -> dict[str, Any] | None:
        if self.down:
            raise IgdbUnavailableError()
        return self.game if self.game and self.game["id"] == igdb_id else None

    async def get_game_by_slug(self, slug: str) -> dict[str, Any] | None:
        if self.down:
            raise IgdbUnavailableError()
        return self.game if self.game and self.game["slug"] == slug else None


class FakeSteam(AbstractSteamStore):
    def __init__(self, item: dict[str, Any] | None = STEAM_ITEM, down: bool = False) -> None:
        self.item, self.down = item, down
        self.asked: list[int] = []

    async def get_item(self, app_id: int) -> dict[str, Any] | None:
        self.asked.append(app_id)
        if self.down:
            raise SteamUnavailableError()
        return self.item

    async def get_details(self, app_id: int) -> dict[str, Any] | None:
        raise AssertionError("não usado")


def _games(**found: Any) -> MagicMock:
    repo = MagicMock()
    repo.get_by_igdb_id = AsyncMock(return_value=found.get("igdb"))
    repo.get_by_steam_app_id = AsyncMock(return_value=found.get("steam"))
    repo.get_by_title = AsyncMock(return_value=found.get("title"))
    return repo


def _service(
    igdb: AbstractIgdbStore | None = None,
    steam: AbstractSteamStore | None = None,
    games: MagicMock | None = None,
    configured: bool = True,
) -> IgdbImportService:
    store = (igdb or FakeIgdb()) if configured else None
    return IgdbImportService(store, games or _games(), steam or FakeSteam())


# ── Entrada ──────────────────────────────────────────────


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("1942", 1942),
        ("  1942 ", 1942),
        ("https://www.igdb.com/games/the-witcher-3-wild-hunt", "the-witcher-3-wild-hunt"),
        ("igdb.com/games/the-witcher-3-wild-hunt/", "the-witcher-3-wild-hunt"),
        ("https://www.igdb.com/games/hades--1?ref=x", "hades--1"),
    ],
)
def test_parse_reference(value: str, expected: int | str) -> None:
    assert parse_igdb_reference(value) == expected


@pytest.mark.parametrize(
    "value", ["", "0", "The Witcher 3", "https://store.steampowered.com/app/1"]
)
def test_parse_reference_rejects_other_text(value: str) -> None:
    with pytest.raises(BadRequestError):
        parse_igdb_reference(value)


# ── Rascunho ─────────────────────────────────────────────


async def test_draft_is_translated() -> None:
    steam = FakeSteam()
    draft = await _service(steam=steam).import_draft("1942")

    assert draft.igdb_id == WITCHER
    assert draft.steam_app_id == 292030
    assert draft.title == "The Witcher 3: Wild Hunt"  # sem ®
    assert draft.genre == "RPG, Aventura"
    assert draft.category == "RPG"
    assert draft.styles == ["Action RPG (ARPG)", "Sandbox / Mundo Aberto (Open World)"]
    assert draft.developer == "CD Projekt RED"  # o primeiro que desenvolveu, não a editora
    assert draft.release_date == date(2015, 5, 19)
    # sinopse em português pela Steam
    assert draft.description == "Você é Geralt de Rívia, um caçador."
    assert draft.description_in_english is False
    assert steam.asked == [292030]
    assert draft.cover_image_url == f"{IMAGES}/t_cover_big_2x/co1wyy.jpg"
    assert len(draft.screenshots) == MAX_SCREENSHOTS
    assert draft.screenshots[0] == f"{IMAGES}/t_1080p/sc0.jpg"
    assert draft.platforms == ["steam", "gog", "playstation", "xbox", "switch"]


async def test_by_link_uses_the_slug() -> None:
    draft = await _service().import_draft("https://www.igdb.com/games/the-witcher-3-wild-hunt")
    assert draft.igdb_id == WITCHER


async def test_without_steam_the_summary_comes_in_english() -> None:
    game = {**WITCHER_GAME, "external_games": []}
    steam = FakeSteam()
    draft = await _service(igdb=FakeIgdb(game), steam=steam).import_draft("1942")

    assert draft.steam_app_id is None
    assert draft.description == 'RPG set in a "visually stunning" fantasy universe.'
    assert draft.description_in_english is True
    assert steam.asked == []


@pytest.mark.parametrize(
    "steam", [FakeSteam(down=True), FakeSteam(item=None), FakeSteam(item={"basic_info": {}})]
)
async def test_steam_without_summary_falls_back_to_english(steam: FakeSteam) -> None:
    draft = await _service(steam=steam).import_draft("1942")
    assert draft.description_in_english is True
    assert draft.description and draft.description.startswith("RPG set in")


async def test_missing_fields_stay_empty() -> None:
    game = {"id": 5, "name": "Jogo Pelado", "game_type": 0}
    draft = await _service(igdb=FakeIgdb(game)).import_draft("5")

    assert draft.title == "Jogo Pelado"
    assert (draft.genre, draft.category, draft.styles) == (None, None, [])
    assert (draft.developer, draft.release_date, draft.cover_image_url) == (None, None, None)
    assert draft.description is None
    assert draft.screenshots == []


async def test_dlc_is_refused() -> None:
    with pytest.raises(BadRequestError):
        await _service(igdb=FakeIgdb({**WITCHER_GAME, "game_type": 1})).import_draft("1942")


async def test_missing_game_is_404() -> None:
    with pytest.raises(NotFoundError):
        await _service(igdb=FakeIgdb(None)).import_draft("1942")
    with pytest.raises(NotFoundError):
        await _service(igdb=FakeIgdb({**WITCHER_GAME, "name": " ™ "})).import_draft("1942")


async def test_igdb_down_is_400() -> None:
    with pytest.raises(BadRequestError, match="unavailable"):
        await _service(igdb=FakeIgdb(down=True)).import_draft("1942")


async def test_not_configured_is_400() -> None:
    with pytest.raises(BadRequestError, match="not configured"):
        await _service(configured=False).import_draft("1942")
    with pytest.raises(BadRequestError, match="not configured"):
        await _service(configured=False).search("witcher")


# ── Duplicatas ───────────────────────────────────────────


async def test_same_igdb_number_is_checked_before_the_network() -> None:
    igdb = FakeIgdb(down=True)  # se fosse à rede, daria 400 e não 409
    with pytest.raises(ConflictError):
        await _service(igdb=igdb, games=_games(igdb=object())).import_draft("1942")


async def test_same_igdb_number_by_link_is_conflict() -> None:
    with pytest.raises(ConflictError):
        await _service(games=_games(igdb=object())).import_draft(
            "igdb.com/games/the-witcher-3-wild-hunt"
        )


async def test_same_steam_number_is_conflict() -> None:
    with pytest.raises(ConflictError, match="Steam"):
        await _service(games=_games(steam=object())).import_draft("1942")


async def test_same_title_is_conflict() -> None:
    with pytest.raises(ConflictError, match="titled"):
        await _service(games=_games(title=object())).import_draft("1942")


# ── Busca ────────────────────────────────────────────────


async def test_search_lists_full_games() -> None:
    igdb = FakeIgdb()
    results = await _service(igdb=igdb).search("  witcher 3 ")

    assert igdb.searched == [("witcher 3", 10)]
    assert results[0].igdb_id == WITCHER
    assert results[0].title == "The Witcher 3: Wild Hunt"
    assert results[0].year == 2015
    assert results[0].cover_image_url == f"{IMAGES}/t_cover_small_2x/co1wyy.jpg"
    assert results[0].platforms == ["PC", "PS4"]
    assert (results[1].year, results[1].cover_image_url, results[1].platforms) == (None, None, [])


@pytest.mark.parametrize("text", ["", " ", "a"])
async def test_search_needs_two_letters(text: str) -> None:
    with pytest.raises(BadRequestError):
        await _service().search(text)


async def test_search_with_igdb_down_is_400() -> None:
    with pytest.raises(BadRequestError, match="unavailable"):
        await _service(igdb=FakeIgdb(down=True)).search("witcher")
