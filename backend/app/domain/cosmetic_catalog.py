"""Itens de personalização do perfil que existem no app (mobile/src/data/personalizacao.ts
e mobile/src/data/temas.ts), com o nível de cada um.

free = todo mundo já tem; store = resgatado na loja (os de "conquista" do pacote também viraram
loja). Ao criar um item no app, acrescente o id aqui. O teste tests/unit/test_cosmetic_catalog.py
avisa se os catálogos divergirem.
"""

from typing import Literal

Tier = Literal["free", "store"]
CosmeticKind = Literal["theme", "border", "name", "combo"]

THEMES: dict[str, Tier] = {
    "uv": "free",
    "neon": "store",
    "esm": "store",
    "brasa": "store",
    "oceano": "store",
    "claro": "free",
    "synth": "store",
    "flor": "store",
    "gelo": "store",
    "ouro": "store",
    "sakura": "store",
    "arcade": "store",
    "vamp": "store",
    "contr": "free",
    "cosmos": "store",
}

BORDERS: dict[str, Tier] = {
    "uv": "free",
    "tracejado": "free",
    "squircle": "free",
    "bronze": "store",
    "prata": "store",
    "ouro": "store",
    "esmeralda": "store",
    "oceano": "store",
    "synth": "store",
    "neon": "store",
    "brasa": "store",
    "gelo": "store",
    "fogo": "store",
    "estrela": "store",
    "duplo": "store",
    "arco": "store",
    "holo": "store",
    "hex": "store",
    "octo": "store",
    "escudo": "store",
    "losango": "store",
    "pixel": "store",
    "eletrico": "store",
    "saturno": "store",
    "aureola": "store",
    "druida": "store",
    "chifres": "store",
    "asas": "store",
    "coroa": "store",
}

# combo-<id> = estilo de nome próprio de um combo (o estilo base com cores trocadas)
NAME_STYLES: dict[str, Tier] = {
    "padrao": "free",
    "limpo": "free",
    "arredondado": "free",
    "manuscrito": "free",
    "impacto": "free",
    "terminal": "free",
    "arcade": "store",
    "pixel-fino": "store",
    "tela-verde": "store",
    "neon": "store",
    "sci-fi": "store",
    "pontos": "store",
    "audiowide": "store",
    "synthwave": "store",
    "glitch": "store",
    "velocidade": "store",
    "bloco": "store",
    "bloco-vazado": "store",
    "militar": "store",
    "aco": "store",
    "ouro-real": "store",
    "floresta": "store",
    "medieval": "store",
    "gotico": "store",
    "pirata": "store",
    "metal": "store",
    "terror": "store",
    "sangue": "store",
    "elegante": "store",
    "celestial": "store",
    "cursiva": "store",
    "gordinha": "store",
    "marcador": "store",
    "quadrinhos": "store",
    "gelo-derretendo": "store",
    "combo-inferno": "store",
    "combo-cosmos": "store",
    "combo-arco-iris": "store",
}

# Combo = borda + estilo de nome; resgatar o combo dá as duas peças.
COMBOS: dict[str, tuple[str, str]] = {
    "inferno": ("fogo", "combo-inferno"),
    "geada": ("gelo", "gelo-derretendo"),
    "tempestade": ("eletrico", "sci-fi"),
    "floresta": ("druida", "floresta"),
    "demonio": ("chifres", "metal"),
    "anjo": ("aureola", "celestial"),
    "celestial": ("asas", "ouro-real"),
    "realeza": ("coroa", "elegante"),
    "cosmos": ("saturno", "combo-cosmos"),
    "arcade": ("pixel", "arcade"),
    "retro-80": ("synth", "synthwave"),
    "arco-iris": ("arco", "combo-arco-iris"),
}

# Combos são vendidos juntos e não têm nível próprio
COMBO_TIERS: dict[str, Tier] = {combo_id: "store" for combo_id in COMBOS}

CATALOG: dict[CosmeticKind, dict[str, Tier]] = {
    "theme": THEMES,
    "border": BORDERS,
    "name": NAME_STYLES,
    "combo": COMBO_TIERS,
}
