"""Categorias principais e estilos dos jogos (planilha "Categorias e Estilos", dez/2026).

O app tem uma cópia desta lista em mobile/src/data/categorias.ts: mude as duas juntas.
O gênero antigo (texto da Steam) continua no jogo, para busca.
"""

MAX_STYLES = 3

CATEGORIES: dict[str, tuple[str, ...]] = {
    "Ação": (
        "Plataforma (2D / 3D)",
        "Hack and Slash",
        "Beat 'em up (Briga de Rua)",
        "Shoot 'em up (Shmup / Navinha)",
        "Survival (Sobrevivência)",
    ),
    "Tiro": (
        "FPS (First-Person Shooter)",
        "TPS (Third-Person Shooter)",
        "Tactical Shooter",
        "Battle Royale",
    ),
    "Aventura": (
        "Point-and-Click",
        "Visual Novel",
        "Filme Interativo (Interactive Drama)",
        "Walking Simulator",
    ),
    "Ação-Aventura": (
        "Metroidvania",
        "Survival Horror",
        "Sandbox / Mundo Aberto (Open World)",
    ),
    "RPG": (
        "Action RPG (ARPG)",
        "JRPG (Japanese RPG)",
        "CRPG (Computer RPG)",
        "Tactical RPG (TRPG / SRPG)",
        "Dungeon Crawler",
        "Soulslike",
        "MMORPG",
        "Roguelike / Roguelite",
    ),
    "Estratégia": (
        "RTS (Real-Time Strategy)",
        "TBS (Turn-Based Strategy)",
        "Grand Strategy",
        "Tower Defense",
        "MOBA",
        "Auto Battler (Auto Chess)",
    ),
    "Simulação": (
        "Simulador de Vida (Life Sim)",
        "Simulador de Fazenda / Cozy Games",
        "Construção e Gerenciamento (Tycoon / City Builder)",
        "Simulador de Veículos / Aviação",
        "Immersive Sim",
    ),
    "Esportes e Corrida": (
        "Simulador Esportivo",
        "Esporte Arcade",
        "SimRacing (Simulador de Corrida)",
        "Corrida Arcade / Kart",
    ),
    "Luta": (
        "Luta 2D / 2.5D Tradicional",
        "Arena Fighter",
        "Platform Fighter",
    ),
    "Quebra-Cabeça e Tabuleiro": (
        "Puzzle de Lógica / Física",
        "Match-3",
        "Card Game (CCG/TCG)",
        "Party Game",
    ),
    "Música e Ritmo": (
        "Simulação de Instrumentos",
        "Dança e Precisão",
    ),
}

# Estilo → categoria dele. Um jogo pode ter estilos de outras categorias (Hades: RPG com
# Hack and Slash), mas a categoria principal é uma só.
STYLE_CATEGORY: dict[str, str] = {
    style: category for category, styles in CATEGORIES.items() for style in styles
}


def check_category(value: str | None) -> str | None:
    if value is not None and value not in CATEGORIES:
        raise ValueError(f"Unknown category: {value}")
    return value


def check_styles(values: list[str] | None) -> list[str]:
    styles = values or []
    unknown = [s for s in styles if s not in STYLE_CATEGORY]
    if unknown:
        raise ValueError(f"Unknown styles: {', '.join(unknown)}")
    if len(set(styles)) != len(styles):
        raise ValueError("Repeated style.")
    if len(styles) > MAX_STYLES:
        raise ValueError(f"At most {MAX_STYLES} styles.")
    return styles
