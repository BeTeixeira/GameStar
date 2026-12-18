"""Scripts do IGDB: escolha do resultado certo, sinopse em português e listas em CSV."""

import importlib.util
import sys
from pathlib import Path
from types import ModuleType

import pytest

SCRIPTS = Path(__file__).resolve().parents[2] / "scripts"


def _load(name: str) -> ModuleType:
    spec = importlib.util.spec_from_file_location(name, SCRIPTS / f"{name}.py")
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.fixture(scope="module")
def mods() -> tuple[ModuleType, ModuleType]:
    sys.path.insert(0, str(SCRIPTS))  # os scripts importam uns aos outros pelo nome
    try:
        return _load("import_igdb_games"), _load("igdb_atualizar_catalogo")
    finally:
        sys.path.remove(str(SCRIPTS))


def _r(igdb_id: int, title: str, year: int | None = None) -> dict[str, object]:
    return {"igdb_id": igdb_id, "title": title, "year": year, "platforms": []}


def test_pick_match_needs_the_same_name(mods: tuple[ModuleType, ModuleType]) -> None:
    imp, _ = mods
    results = [_r(1, "Halo 5: Guardians - Edition"), _r(2, "Halo 5: Guardians")]
    assert imp.pick_match(results, "halo 5 guardians", None) == ("exato", results[1])
    assert imp.pick_match(results[:1], "Halo 5: Guardians", None)[0] == "parecido"
    assert imp.pick_match([], "Halo 5", None) == ("nao_achou", None)


def test_pick_match_uses_the_year_to_break_ties(mods: tuple[ModuleType, ModuleType]) -> None:
    imp, _ = mods
    results = [_r(1, "Demon's Souls", 2009), _r(2, "Demon's Souls", 2020)]
    assert imp.pick_match(results, "Demon's Souls", 2020)[1] == results[1]
    assert imp.pick_match(results, "Demon's Souls", None)[1] == results[0]
    assert imp.pick_match(results, "Demon's Souls", 1999)[1] == results[0]


def test_year_in_the_name_separates_same_name_games(
    mods: tuple[ModuleType, ModuleType],
) -> None:
    imp, _ = mods
    assert imp.split_year("God of War (2005)") == ("God of War", 2005)
    assert imp.split_year("God of War") == ("God of War", None)
    assert imp.split_year("Halo (Remaster)") == ("Halo (Remaster)", None)
    results = [_r(1, "God of War", 2018), _r(2, "God of War", 2005)]
    name, year = imp.split_year("God of War (2005)")
    assert imp.pick_match(results, name, year)[1] == results[1]


def test_simpler_query_drops_plus_and_accents(mods: tuple[ModuleType, ModuleType]) -> None:
    imp, _ = mods
    assert imp.simpler_query("Pokémon GO") == "Pokemon GO"
    assert imp.simpler_query("Advance Wars 1+2: Re-Boot Camp") == "Advance Wars 1 2 Re Boot Camp"
    assert (
        imp.simpler_query("Super Mario 3D World + Bowser's Fury")
        == "Super Mario 3D World Bowser's Fury"
    )


def test_csv_synopsis_replaces_only_the_english_one(mods: tuple[ModuleType, ModuleType]) -> None:
    imp, _ = mods
    english = {"title": "X", "description": "In English.", "description_in_english": True}
    body, in_english = imp.game_body(english, "Em português.")
    assert body == {"title": "X", "description": "Em português."}
    assert in_english is False

    body, in_english = imp.game_body(english, "")
    assert body["description"] == "In English." and in_english is True

    steam = {"title": "X", "description": "Da Steam.", "description_in_english": False}
    assert imp.game_body(steam, "Minha.")[0]["description"] == "Da Steam."


def test_read_list(mods: tuple[ModuleType, ModuleType], tmp_path: Path) -> None:
    imp, _ = mods
    path = tmp_path / "lista.csv"
    path.write_text(
        "Jogo;Ano;Sinopse\nBloodborne;2015;Caçada.\n#Pulado;;\n;;\nMinecraft;;Blocos.\n",
        encoding="utf-8",
    )
    wanted = imp.read_list(path)
    assert [(w.title, w.year, w.synopsis) for w in wanted] == [
        ("Bloodborne", 2015, "Caçada."),
        ("Minecraft", None, "Blocos."),
    ]


def test_synopses_match_by_normalized_title(
    mods: tuple[ModuleType, ModuleType], tmp_path: Path
) -> None:
    _, upd = mods
    path = tmp_path / "sinopses.csv"
    path.write_text("Título;Sinopse\nSPORE™;Evolua.\nVazio;\n", encoding="utf-8")
    synopses = upd.read_synopses(path)
    assert len(synopses) == 1
    assert upd.synopsis_change({"title": "Spore", "description": "Old"}, synopses) == "Evolua."
    assert upd.synopsis_change({"title": "Spore", "description": "Evolua."}, synopses) is None
    assert upd.synopsis_change({"title": "Outro", "description": None}, synopses) is None


def test_release_year(mods: tuple[ModuleType, ModuleType]) -> None:
    _, upd = mods
    assert upd.release_year({"release_date": "2015-03-24"}) == 2015
    assert upd.release_year({"release_date": None}) is None


@pytest.mark.parametrize("name", ["catalogo_igdb.csv", "sinopses_catalogo.csv"])
def test_shipped_lists_are_readable(mods: tuple[ModuleType, ModuleType], name: str) -> None:
    imp, upd = mods
    if name == "catalogo_igdb.csv":
        wanted = imp.read_list(SCRIPTS / name)
        assert len(wanted) >= 100 and all(w.synopsis for w in wanted)
        assert len({w.title for w in wanted}) == len(wanted)
    else:
        assert len(upd.read_synopses(SCRIPTS / name)) >= 40


def test_platform_script_picks_linked_games_without_platforms() -> None:
    sys.path.insert(0, str(SCRIPTS))
    try:
        script = _load("igdb_plataformas")
    finally:
        sys.path.remove(str(SCRIPTS))
    games = [
        {"title": "A", "igdb_id": 1, "platforms": []},
        {"title": "B", "igdb_id": 2, "platforms": ["steam"]},
        {"title": "C", "igdb_id": None, "platforms": []},
        {"title": "D", "igdb_id": None, "platforms": ["xbox"]},
    ]
    linked, unlinked = script.games_to_fill(games, redo=False)
    assert ([g["title"] for g in linked], [g["title"] for g in unlinked]) == (["A"], ["C"])
    linked, unlinked = script.games_to_fill(games, redo=True)
    titles = ([g["title"] for g in linked], [g["title"] for g in unlinked])
    assert titles == (["A", "B"], ["C", "D"])
