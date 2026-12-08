// Categorias principais e estilos dos jogos (planilha "Categorias e Estilos", dez/2026).
// Cópia de backend/app/domain/game_categories.py: mude as duas juntas.
// O gênero antigo (texto da Steam) continua no jogo, para busca.

export const MAX_STYLES = 3;

export const CATEGORIES: { name: string; styles: string[] }[] = [
  { name: "Ação", styles: [
    "Plataforma (2D / 3D)",
    "Hack and Slash",
    "Beat 'em up (Briga de Rua)",
    "Shoot 'em up (Shmup / Navinha)",
    "Survival (Sobrevivência)",
  ] },
  { name: "Tiro", styles: [
    "FPS (First-Person Shooter)",
    "TPS (Third-Person Shooter)",
    "Tactical Shooter",
    "Battle Royale",
  ] },
  { name: "Aventura", styles: [
    "Point-and-Click",
    "Visual Novel",
    "Filme Interativo (Interactive Drama)",
    "Walking Simulator",
  ] },
  { name: "Ação-Aventura", styles: [
    "Metroidvania",
    "Survival Horror",
    "Sandbox / Mundo Aberto (Open World)",
  ] },
  { name: "RPG", styles: [
    "Action RPG (ARPG)",
    "JRPG (Japanese RPG)",
    "CRPG (Computer RPG)",
    "Tactical RPG (TRPG / SRPG)",
    "Dungeon Crawler",
    "Soulslike",
    "MMORPG",
    "Roguelike / Roguelite",
  ] },
  { name: "Estratégia", styles: [
    "RTS (Real-Time Strategy)",
    "TBS (Turn-Based Strategy)",
    "Grand Strategy",
    "Tower Defense",
    "MOBA",
    "Auto Battler (Auto Chess)",
  ] },
  { name: "Simulação", styles: [
    "Simulador de Vida (Life Sim)",
    "Simulador de Fazenda / Cozy Games",
    "Construção e Gerenciamento (Tycoon / City Builder)",
    "Simulador de Veículos / Aviação",
    "Immersive Sim",
  ] },
  { name: "Esportes e Corrida", styles: [
    "Simulador Esportivo",
    "Esporte Arcade",
    "SimRacing (Simulador de Corrida)",
    "Corrida Arcade / Kart",
  ] },
  { name: "Luta", styles: [
    "Luta 2D / 2.5D Tradicional",
    "Arena Fighter",
    "Platform Fighter",
  ] },
  { name: "Quebra-Cabeça e Tabuleiro", styles: [
    "Puzzle de Lógica / Física",
    "Match-3",
    "Card Game (CCG/TCG)",
    "Party Game",
  ] },
  { name: "Música e Ritmo", styles: [
    "Simulação de Instrumentos",
    "Dança e Precisão",
  ] },
];

// Estilo → categoria dele (um jogo pode ter estilos de outras categorias)
export const STYLE_CATEGORY: Record<string, string> = Object.fromEntries(
  CATEGORIES.flatMap((c) => c.styles.map((s) => [s, c.name])),
);
