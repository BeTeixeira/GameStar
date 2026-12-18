"""Traduz as plataformas e lojas de um jogo do IGDB para as nossas (app/domain/game_platforms.py).

Lojas de PC vêm dos ids externos do jogo (external_games). Consoles vêm da família da
plataforma (PlayStation, Xbox) ou do número dela (Nintendo, que separamos por aparelho).
"""

from typing import Any

from app.domain.game_platforms import check_platforms

# external_game_source do IGDB → loja de PC
STORE_SOURCES = {1: "steam", 26: "epic", 5: "gog"}
PC_PLATFORMS = {6, 14, 3}  # Windows, Mac, Linux
FAMILIES = {1: "playstation", 2: "xbox"}
# Número da plataforma no IGDB → nossa plataforma (o que não está aqui é ignorado)
PLATFORM_IDS = {
    130: "switch",  # Nintendo Switch
    508: "switch",  # Nintendo Switch 2
    20: "ds",  # Nintendo DS
    159: "ds",  # Nintendo DSi
    37: "ds",  # Nintendo 3DS
    137: "ds",  # New Nintendo 3DS
    5: "wii",
    41: "wii",  # Wii U
    18: "nintendo-classico",  # NES
    99: "nintendo-classico",  # Famicom
    19: "nintendo-classico",  # SNES
    58: "nintendo-classico",  # Super Famicom
    4: "nintendo-classico",  # Nintendo 64
    21: "nintendo-classico",  # GameCube
    33: "nintendo-classico",  # Game Boy
    22: "nintendo-classico",  # Game Boy Color
    24: "nintendo-classico",  # Game Boy Advance
    34: "android",
    39: "ios",
}


def _dicts(value: Any) -> list[dict[str, Any]]:
    return [item for item in value or [] if isinstance(item, dict)]


def platforms_from_igdb(game: dict[str, Any]) -> list[str]:
    found: set[str] = set()
    on_pc = False
    for platform in _dicts(game.get("platforms")):
        number = platform.get("id")
        if number in PC_PLATFORMS:
            on_pc = True
        elif platform.get("platform_family") in FAMILIES:
            found.add(FAMILIES[platform["platform_family"]])
        elif number in PLATFORM_IDS:
            found.add(PLATFORM_IDS[number])
    stores = {
        STORE_SOURCES[source]
        for external in _dicts(game.get("external_games"))
        if (source := external.get("external_game_source")) in STORE_SOURCES
    }
    found |= stores
    if on_pc and not stores:
        found.add("pc-outras")
    return check_platforms(list(found))
