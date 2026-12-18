"""Plataformas dos jogos, para o filtro do catálogo em duas etapas: grupo e plataforma.

O app tem uma cópia desta lista em mobile/src/data/plataformas.ts: mude as duas juntas.
Um jogo pode estar em várias plataformas; a ordem salva é sempre a desta lista.
"""

from typing import NamedTuple


class PlatformGroup(NamedTuple):
    code: str
    name: str
    platforms: tuple[tuple[str, str], ...]  # (código, nome)


PLATFORM_GROUPS: tuple[PlatformGroup, ...] = (
    PlatformGroup(
        "pc",
        "PC",
        (
            ("steam", "Steam"),
            ("epic", "Epic Games"),
            ("gog", "GOG"),
            ("pc-outras", "Outras lojas de PC"),
        ),
    ),
    PlatformGroup(
        "console",
        "Console",
        (
            ("playstation", "PlayStation"),
            ("xbox", "Xbox"),
            ("switch", "Nintendo Switch"),
            ("ds", "Nintendo DS / 3DS"),
            ("wii", "Wii / Wii U"),
            ("nintendo-classico", "Nintendo clássico"),
        ),
    ),
    PlatformGroup("mobile", "Celular", (("android", "Android"), ("ios", "iPhone (iOS)"))),
)

PLATFORM_ORDER: dict[str, int] = {
    code: index
    for index, code in enumerate(code for group in PLATFORM_GROUPS for code, _ in group.platforms)
}


def check_platforms(values: list[str] | None) -> list[str]:
    platforms = values or []
    unknown = [p for p in platforms if p not in PLATFORM_ORDER]
    if unknown:
        raise ValueError(f"Unknown platforms: {', '.join(unknown)}")
    if len(set(platforms)) != len(platforms):
        raise ValueError("Repeated platform.")
    return sorted(platforms, key=PLATFORM_ORDER.__getitem__)
