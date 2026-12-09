"""Script que preenche na planilha o que o IGDB diria de cada jogo (IGDB falso)."""

import csv
import importlib.util
import sys
from pathlib import Path
from types import ModuleType
from typing import Any

import pytest

from app.domain.interfaces.igdb_store import AbstractIgdbStore

SCRIPTS = Path(__file__).resolve().parents[2] / "scripts"


@pytest.fixture(scope="module")
def mod() -> ModuleType:
    sys.path.insert(0, str(SCRIPTS))  # o script importa import_steam_games pelo nome
    try:
        path = SCRIPTS / "igdb_comparar_categorias.py"
        spec = importlib.util.spec_from_file_location("igdb_comparar_categorias", path)
        assert spec and spec.loader
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module
    finally:
        sys.path.remove(str(SCRIPTS))


class FakeIgdb(AbstractIgdbStore):
    def __init__(self, results: dict[str, list[dict[str, Any]]]) -> None:
        self.results = results

    async def search(
        self, text: str, limit: int, *, detailed: bool = False
    ) -> list[dict[str, Any]]:
        assert detailed
        return self.results.get(text, [])

    async def get_game(self, igdb_id: int) -> dict[str, Any] | None:
        raise AssertionError("não usado")

    async def get_game_by_slug(self, slug: str) -> dict[str, Any] | None:
        raise AssertionError("não usado")


async def test_fills_the_igdb_columns(mod: ModuleType, tmp_path: Path) -> None:
    source = tmp_path / "proposta.csv"
    source.write_text(
        "Origem;Título;Categoria;IGDB: categoria;IGDB: estilos\n"
        "No app;Dota 2;Estratégia;;\n"
        "No app;Jogo Sumido;;;\n",
        encoding="utf-8-sig",
    )
    igdb = FakeIgdb(
        {
            "Dota 2": [
                {"id": 1, "name": "Dota Underlords", "genres": [{"name": "Strategy"}]},
                {"id": 2963, "name": "Dota 2", "genres": [{"name": "MOBA"}]},
            ]
        }
    )
    output = tmp_path / "saida.csv"
    await mod.compare(igdb, source, output, delay=0)

    with output.open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f, delimiter=";"))
    # nome igual ganha do primeiro resultado
    assert rows[0]["IGDB: nome encontrado"] == "Dota 2"
    assert rows[0]["IGDB: número"] == "2963"
    assert rows[0]["IGDB: categoria"] == "Estratégia"
    assert rows[0]["IGDB: estilos"] == "MOBA"
    assert rows[0]["Categoria"] == "Estratégia"  # a proposta fica como estava
    assert rows[1]["IGDB: nome encontrado"] == "(não achou)"
