"""Script de importação do catálogo: comparação com o que já existe e o modo simulação."""

import importlib.util
import json
from pathlib import Path
from types import ModuleType

import httpx
import pytest

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "import_steam_games.py"


@pytest.fixture(scope="module")
def mod() -> ModuleType:
    spec = importlib.util.spec_from_file_location("import_steam_games", SCRIPT)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _catalog(mod: ModuleType, *games: tuple[str, int | None]):  # type: ignore[no-untyped-def]
    return mod.Catalog([{"title": t, "steam_app_id": sid} for t, sid in games])


# ── Nomes equivalentes ────────────────────────────────────


@pytest.mark.parametrize(
    ("a", "b"),
    [
        ("Overcooked! 2", "overcooked 2"),
        ("DAVE THE DIVER", "Dave the Diver"),
        ("Marvel’s Spider-Man Remastered™", "marvels spider man remastered"),
        ("A Lenda do Herói", "a lenda do heroi"),
        ("Portal II", "Portal 2"),
    ],
)
def test_equivalent_names_normalize_the_same(mod: ModuleType, a: str, b: str) -> None:
    assert mod.normalize_title(a) == mod.normalize_title(b)


# ── Classificação ─────────────────────────────────────────


def test_same_steam_number_already_exists(mod: ModuleType) -> None:
    catalog = _catalog(mod, ("Nome antigo qualquer", 413150))
    assert mod.classify(413150, "Stardew Valley", catalog) == ("existe", "Nome antigo qualquer")


def test_same_name_with_other_punctuation_already_exists(mod: ModuleType) -> None:
    catalog = _catalog(mod, ("Overcooked 2", None))
    assert mod.classify(728880, "Overcooked! 2", catalog) == ("existe", "Overcooked 2")


@pytest.mark.parametrize(
    ("existing", "new"),
    [
        ("Sea of Thieves", "Sea of Thieves: 2026 Edition"),
        ("Spider-Man Remastered", "Marvel's Spider-Man Remastered"),
        ("Portal", "Portal 2"),  # pode ser outro jogo: só avisa, não pula
    ],
)
def test_similar_names_are_flagged_not_skipped(mod: ModuleType, existing: str, new: str) -> None:
    catalog = _catalog(mod, (existing, None))
    assert mod.classify(1, new, catalog) == ("parecido", existing)


def test_unrelated_game_is_new(mod: ModuleType) -> None:
    catalog = _catalog(mod, ("Celeste", None), ("Hades", None))
    assert mod.classify(2, "Hollow Knight", catalog) == ("novo", "")


def test_short_common_words_do_not_make_everything_similar(mod: ModuleType) -> None:
    catalog = _catalog(mod, ("The Witcher 3: Wild Hunt", None))
    assert mod.classify(3, "The Last of Us Part I", catalog)[0] == "novo"


# ── Catálogo da API (só leitura, paginado) ────────────────


def test_fetch_catalog_reads_every_page(mod: ModuleType) -> None:
    games = [{"title": f"Jogo {i}", "steam_app_id": i} for i in range(130)]

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "GET" and "authorization" not in request.headers
        skip = int(request.url.params["skip"])
        limit = int(request.url.params["limit"])
        return httpx.Response(200, content=json.dumps(games[skip : skip + limit]))

    with httpx.Client(base_url="http://api", transport=httpx.MockTransport(handler)) as client:
        catalog = mod.fetch_catalog(client)
    assert catalog.size == 130
    assert mod.classify(129, "Outro nome", catalog) == ("existe", "Jogo 129")


# ── Simulação ─────────────────────────────────────────────


def test_simulation_groups_the_list(mod: ModuleType) -> None:
    catalog = _catalog(mod, ("Overcooked 2", None), ("Sea of Thieves", None), ("Hades", 1145360))
    wanted = [
        (728880, "Overcooked! 2"),
        (1172620, "Sea of Thieves: 2026 Edition"),
        (1145360, "Hades"),
        (367520, "Hollow Knight"),
    ]
    report = mod.simulate(wanted, catalog)
    assert [n for _, n, _ in report["existe"]] == ["Overcooked! 2", "Hades"]
    assert [(n, m) for _, n, m in report["parecido"]] == [
        ("Sea of Thieves: 2026 Edition", "Sea of Thieves")
    ]
    assert [n for _, n, _ in report["novo"]] == ["Hollow Knight"]
