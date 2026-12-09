"""Traduz a classificação do IGDB para a planilha de categorias do GameStar.

O IGDB não tem os estilos da planilha prontos: junta gênero ("Shooter"), tema ("Horror"),
modo de jogo ("Battle Royale") e câmera ("First person"). Cada regra abaixo olha esses
quatro e, na ordem, sugere até 3 estilos. A categoria principal é a do primeiro estilo.
Estilos que o IGDB não sabe dizer (Metroidvania, Soulslike, JRPG, Roguelike...) ficam
para o admin escolher.
"""

from collections.abc import Callable
from typing import Any

from app.domain.game_categories import MAX_STYLES, STYLE_CATEGORY

RPG = "Role-playing (RPG)"
HACK_AND_SLASH = "Hack and slash/Beat 'em up"


class _Facts:
    def __init__(self, game: dict[str, Any]) -> None:
        self.genres = _names(game.get("genres"))
        self.themes = _names(game.get("themes"))
        self.modes = _names(game.get("game_modes"))
        self.views = _names(game.get("player_perspectives"))


def _names(items: Any) -> set[str]:
    if not isinstance(items, list):
        return set()
    return {str(i["name"]) for i in items if isinstance(i, dict) and i.get("name")}


def _rpg_style(f: _Facts) -> str | None:
    if RPG not in f.genres:
        return None
    if "Massively Multiplayer Online (MMO)" in f.modes:
        return "MMORPG"
    if f.genres & {"Turn-based strategy (TBS)", "Tactical"}:
        return "Tactical RPG (TRPG / SRPG)"
    if "Bird view / Isometric" in f.views:
        return "CRPG (Computer RPG)"
    if (
        "Action" in f.themes
        or HACK_AND_SLASH in f.genres
        or f.views
        & {
            "First person",
            "Third person",
        }
    ):
        return "Action RPG (ARPG)"
    return None


def _when(style: str, test: Callable[[_Facts], bool]) -> Callable[[_Facts], str | None]:
    return lambda f: style if test(f) else None


def _shooter(f: _Facts) -> bool:
    return "Shooter" in f.genres


def _sim(f: _Facts) -> bool:
    return "Simulator" in f.genres


# Ordem = prioridade: os 3 primeiros que baterem viram os estilos do jogo
_RULES: list[Callable[[_Facts], str | None]] = [
    _when("Battle Royale", lambda f: "Battle Royale" in f.modes),
    _when("Tactical Shooter", lambda f: _shooter(f) and "Tactical" in f.genres),
    _when(
        "Survival Horror",
        lambda f: "Horror" in f.themes and ("Survival" in f.themes or "Adventure" in f.genres),
    ),
    _when(
        "Survival (Sobrevivência)",
        lambda f: "Survival" in f.themes and "Horror" not in f.themes,
    ),
    _rpg_style,
    _when("FPS (First-Person Shooter)", lambda f: _shooter(f) and "First person" in f.views),
    _when("TPS (Third-Person Shooter)", lambda f: _shooter(f) and "Third person" in f.views),
    _when("Shoot 'em up (Shmup / Navinha)", lambda f: _shooter(f) and "Side view" in f.views),
    _when("Platform Fighter", lambda f: {"Fighting", "Platform"} <= f.genres),
    _when("Luta 2D / 2.5D Tradicional", lambda f: "Fighting" in f.genres),
    _when("Plataforma (2D / 3D)", lambda f: "Platform" in f.genres and "Fighting" not in f.genres),
    _when("Hack and Slash", lambda f: HACK_AND_SLASH in f.genres and RPG not in f.genres),
    _when("Point-and-Click", lambda f: "Point-and-click" in f.genres),
    _when("Visual Novel", lambda f: "Visual Novel" in f.genres),
    _when("SimRacing (Simulador de Corrida)", lambda f: "Racing" in f.genres and _sim(f)),
    _when("Simulador Esportivo", lambda f: "Sport" in f.genres and _sim(f)),
    _when("Corrida Arcade / Kart", lambda f: "Racing" in f.genres and not _sim(f)),
    _when("Esporte Arcade", lambda f: "Sport" in f.genres and not _sim(f)),
    _when(
        "Construção e Gerenciamento (Tycoon / City Builder)",
        lambda f: _sim(f) and "Business" in f.themes,
    ),
    _when("RTS (Real-Time Strategy)", lambda f: "Real Time Strategy (RTS)" in f.genres),
    _when(
        "TBS (Turn-Based Strategy)",
        lambda f: (
            RPG not in f.genres
            and (
                "Turn-based strategy (TBS)" in f.genres
                or "4X (explore, expand, exploit, and exterminate)" in f.themes
            )
        ),
    ),
    _when("MOBA", lambda f: "MOBA" in f.genres),
    _when("Card Game (CCG/TCG)", lambda f: "Card & Board Game" in f.genres),
    _when("Puzzle de Lógica / Física", lambda f: "Puzzle" in f.genres),
    _when("Party Game", lambda f: "Party" in f.themes or "Quiz/Trivia" in f.genres),
    _when("Dança e Precisão", lambda f: "Music" in f.genres),
    _when(
        "Sandbox / Mundo Aberto (Open World)",
        lambda f: bool(f.themes & {"Open world", "Sandbox"}),
    ),
]

# Sem nenhum estilo, a categoria ainda pode sair do gênero (ex.: só "Simulator")
_FALLBACK = [
    (RPG, "RPG"),
    ("Shooter", "Tiro"),
    ("Simulator", "Simulação"),
    ("Strategy", "Estratégia"),
    ("Adventure", "Aventura"),
]


def classify(game: dict[str, Any]) -> tuple[str | None, list[str]]:
    """(categoria, estilos) sugeridos para um jogo do IGDB; (None, []) se nada bater."""
    facts = _Facts(game)
    styles: list[str] = []
    for rule in _RULES:
        style = rule(facts)
        if style and style not in styles:
            styles.append(style)
        if len(styles) == MAX_STYLES:
            break
    if styles:
        return STYLE_CATEGORY[styles[0]], styles
    category = next((cat for genre, cat in _FALLBACK if genre in facts.genres), None)
    return category, []
