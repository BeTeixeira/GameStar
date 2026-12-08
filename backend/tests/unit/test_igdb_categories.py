"""Tradução da classificação do IGDB (gêneros, temas, modos, câmera) para a planilha."""

from typing import Any

import pytest

from app.domain.game_categories import CATEGORIES, STYLE_CATEGORY
from app.services.igdb_categories import classify


def _game(
    genres: list[str] = (),  # type: ignore[assignment]
    themes: list[str] = (),  # type: ignore[assignment]
    modes: list[str] = (),  # type: ignore[assignment]
    views: list[str] = (),  # type: ignore[assignment]
) -> dict[str, Any]:
    return {
        "genres": [{"id": i, "name": n} for i, n in enumerate(genres)],
        "themes": [{"id": i, "name": n} for i, n in enumerate(themes)],
        "game_modes": [{"id": i, "name": n} for i, n in enumerate(modes)],
        "player_perspectives": [{"id": i, "name": n} for i, n in enumerate(views)],
    }


@pytest.mark.parametrize(
    ("game", "category", "styles"),
    [
        # Counter-Strike
        (
            _game(["Shooter", "Tactical"], ["Action"], ["Multiplayer"], ["First person"]),
            "Tiro",
            ["Tactical Shooter", "FPS (First-Person Shooter)"],
        ),
        # PUBG
        (
            _game(["Shooter"], ["Action"], ["Battle Royale"], ["Third person"]),
            "Tiro",
            ["Battle Royale", "TPS (Third-Person Shooter)"],
        ),
        # Final Fantasy XIV
        (
            _game(["Role-playing (RPG)"], ["Fantasy"], ["Massively Multiplayer Online (MMO)"]),
            "RPG",
            ["MMORPG"],
        ),
        # Fire Emblem
        (
            _game(["Role-playing (RPG)", "Strategy", "Tactical", "Turn-based strategy (TBS)"]),
            "RPG",
            ["Tactical RPG (TRPG / SRPG)"],
        ),
        # Baldur's Gate 3
        (
            _game(["Role-playing (RPG)", "Adventure"], views=["Bird view / Isometric"]),
            "RPG",
            ["CRPG (Computer RPG)"],
        ),
        # The Witcher 3
        (
            _game(
                ["Role-playing (RPG)", "Adventure"],
                ["Action", "Fantasy", "Open world"],
                views=["Third person"],
            ),
            "RPG",
            ["Action RPG (ARPG)", "Sandbox / Mundo Aberto (Open World)"],
        ),
        # Resident Evil 2
        (
            _game(
                ["Shooter", "Adventure"], ["Action", "Horror", "Survival"], views=["Third person"]
            ),
            "Ação-Aventura",
            ["Survival Horror", "TPS (Third-Person Shooter)"],
        ),
        # Rust
        (
            _game(
                ["Shooter", "Adventure"],
                ["Action", "Survival", "Sandbox", "Open world"],
                views=["First person"],
            ),
            "Ação",
            [
                "Survival (Sobrevivência)",
                "FPS (First-Person Shooter)",
                "Sandbox / Mundo Aberto (Open World)",
            ],
        ),
        # Euro Truck Simulator 2
        (_game(["Simulator"]), "Simulação", []),
        # Cities: Skylines
        (
            _game(["Simulator", "Strategy"], ["Business", "Sandbox"]),
            "Simulação",
            [
                "Construção e Gerenciamento (Tycoon / City Builder)",
                "Sandbox / Mundo Aberto (Open World)",
            ],
        ),
        # Assetto Corsa
        (
            _game(["Racing", "Simulator"]),
            "Esportes e Corrida",
            ["SimRacing (Simulador de Corrida)"],
        ),
        # Mario Kart
        (_game(["Racing", "Arcade"]), "Esportes e Corrida", ["Corrida Arcade / Kart"]),
        # EA FC
        (_game(["Sport", "Simulator"]), "Esportes e Corrida", ["Simulador Esportivo"]),
        # Street Fighter
        (_game(["Fighting"], views=["Side view"]), "Luta", ["Luta 2D / 2.5D Tradicional"]),
        # Hollow Knight: plataforma; "Metroidvania" não existe no IGDB
        (_game(["Platform", "Adventure", "Indie"]), "Ação", ["Plataforma (2D / 3D)"]),
        # Slay the Spire
        (
            _game(["Strategy", "Card & Board Game", "Indie"]),
            "Quebra-Cabeça e Tabuleiro",
            ["Card Game (CCG/TCG)"],
        ),
        # Monkey Island
        (_game(["Point-and-click", "Adventure"], ["Comedy"]), "Aventura", ["Point-and-Click"]),
        # Dota 2
        (_game(["MOBA", "Strategy"]), "Estratégia", ["MOBA"]),
        # Beat Saber
        (_game(["Music"]), "Música e Ritmo", ["Dança e Precisão"]),
        # Jackbox
        (_game(["Quiz/Trivia"], ["Party"]), "Quebra-Cabeça e Tabuleiro", ["Party Game"]),
        # só "Adventure": categoria sem estilo
        (_game(["Adventure"]), "Aventura", []),
        # nada que a planilha conheça
        (_game(["Indie"], ["Comedy"]), None, []),
    ],
)
def test_classify(game: dict[str, Any], category: str | None, styles: list[str]) -> None:
    assert classify(game) == (category, styles)


def test_every_answer_is_in_the_official_list() -> None:
    category, styles = classify(
        _game(
            ["Shooter", "Role-playing (RPG)", "Platform", "Puzzle", "Racing", "Sport"],
            [
                "Horror",
                "Survival",
                "Open world",
                "Party",
                "4X (explore, expand, exploit, and exterminate)",
            ],
            ["Battle Royale", "Massively Multiplayer Online (MMO)"],
            ["First person", "Third person"],
        )
    )
    assert category in CATEGORIES
    assert 1 <= len(styles) <= 3
    assert all(style in STYLE_CATEGORY for style in styles)


def test_missing_lists_are_ignored() -> None:
    assert classify({}) == (None, [])
    assert classify({"genres": None, "themes": [{"id": 1}]}) == (None, [])
