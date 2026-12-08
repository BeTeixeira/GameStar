"""Script que aplica a planilha de categorias: o que muda, o que é pulado e os erros."""

import importlib.util
import sys
from pathlib import Path
from types import ModuleType

import pytest

SCRIPTS = Path(__file__).resolve().parents[2] / "scripts"


@pytest.fixture(scope="module")
def mod() -> ModuleType:
    sys.path.insert(0, str(SCRIPTS))  # o script importa import_steam_games pelo nome
    try:
        spec = importlib.util.spec_from_file_location(
            "aplicar_categorias", SCRIPTS / "aplicar_categorias.py"
        )
        assert spec and spec.loader
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module
    finally:
        sys.path.remove(str(SCRIPTS))


def _row(title: str, category: str = "", *styles: str) -> dict[str, str]:
    row = {"Título": title, "Categoria": category}
    for i, style in enumerate(styles, 1):
        row[f"Estilo {i}"] = style
    return row


GAMES = [
    {"id": "1", "title": "Hades", "category": None, "styles": []},
    {"id": "2", "title": "Dota 2", "category": "Estratégia", "styles": ["MOBA"]},
    {"id": "3", "title": "Overcooked! 2", "category": None, "styles": []},
]


def test_plan(mod: ModuleType) -> None:
    plan = mod.plan_changes(
        [
            # nome da planilha original, com o inglês entre parênteses
            _row("Hades", "RPG (Role-Playing Game)", "Roguelike / Roguelite", "Hack and Slash"),
            _row("Dota 2", "Estratégia (Strategy)", "MOBA"),
            # sem categoria: vem do primeiro estilo; nome com pontuação diferente
            _row("Overcooked 2", "", "Party Game"),
            _row("Am I Nima"),
            _row("Celeste", "Ação", "Plataforma (2D / 3D)"),
            _row("Jogo Errado", "Indie"),
            _row("Outro Errado", "RPG", "Roguelike"),
        ],
        GAMES,
    )
    assert [(g["id"], c, s) for g, c, s in plan.changes] == [
        ("1", "RPG", ["Roguelike / Roguelite", "Hack and Slash"]),
        ("3", "Quebra-Cabeça e Tabuleiro", ["Party Game"]),
    ]
    assert plan.same == ["Dota 2"]
    assert plan.empty == ["Am I Nima"]
    assert plan.missing == ["Celeste"]
    assert [line.split(":")[0] for line in plan.errors] == ["Jogo Errado", "Outro Errado"]
