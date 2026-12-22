import { Game, LibraryStatus } from "../types";

// ============================================================
// "EM DESTAQUE" DO PERFIL NO SITE: até 9 capas numa linha.
// Primeiro os (até 3) jogos que a pessoa escolheu; o resto da linha é completado com
// os jogos que ela avaliou (nota maior primeiro) e, depois, os da lista dela.
// ============================================================

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function showcaseGames(
  getGame: (id: string) => Game | undefined,
  featuredIds: string[],
  ratings: Map<string, number>,
  statuses: Record<string, LibraryStatus> | null,
  max = 9
): Game[] {
  const rated = [...ratings.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const ids = [...featuredIds, ...rated, ...Object.keys(statuses ?? {})];
  const out: Game[] = [];
  for (const id of ids) {
    if (out.length >= max) break;
    if (out.some((g) => g.id === id)) continue;
    const game = getGame(id);
    if (game) out.push(game);
  }
  return out;
}

// "dez/2026" a partir da data de criação da conta (AAAA-MM-DD...); null se não houver
export function memberSince(createdAt: string | null | undefined): string | null {
  const match = createdAt?.match(/^(\d{4})-(\d{2})/);
  if (!match) return null;
  return `${MONTHS[parseInt(match[2], 10) - 1]}/${match[1]}`;
}
