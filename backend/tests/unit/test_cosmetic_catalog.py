import re
from pathlib import Path

import pytest

from app.domain.cosmetic_catalog import BORDERS, COMBOS, NAME_STYLES, THEMES

MOBILE_DATA = Path(__file__).resolve().parents[3] / "mobile" / "src" / "data"


def test_catalog_sizes() -> None:
    assert (len(THEMES), len(BORDERS), len(NAME_STYLES), len(COMBOS)) == (15, 29, 38, 12)


def test_combo_parts_exist() -> None:
    for border_id, name_id in COMBOS.values():
        assert border_id in BORDERS
        assert name_id in NAME_STYLES


def _ids(text: str, block: str) -> dict[str, str]:
    """Pares id → tier de um bloco `export const BLOCK` do app."""
    start = text.index(f"export const {block}")
    end = text.index("];", start)
    pairs = re.findall(r'"?id"?: "([^"]+)".*?"?tier"?: "(\w+)"', text[start:end], flags=re.S)
    return dict(pairs)


@pytest.mark.skipif(not MOBILE_DATA.exists(), reason="mobile app not present")
def test_backend_catalog_matches_mobile_catalog() -> None:
    """O app e a API precisam conhecer os mesmos itens; ao criar um, atualize os dois."""
    themes = (MOBILE_DATA / "temas.ts").read_text(encoding="utf-8")
    cosmetics = (MOBILE_DATA / "personalizacao.ts").read_text(encoding="utf-8")

    assert _ids(themes, "THEMES") == THEMES
    assert _ids(cosmetics, "BORDERS") == BORDERS
    assert _ids(cosmetics, "NAME_STYLES") == NAME_STYLES
    combo_ids = re.findall(r'"id": "([^"]+)", "name"', cosmetics[cosmetics.index("COMBOS") :])
    assert set(combo_ids) == set(COMBOS)
