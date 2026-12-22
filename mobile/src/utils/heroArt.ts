import { Game } from "../types";

// ============================================================
// ARTE LARGA DO JOGO (site) — a imagem grande do topo do catálogo e da página do jogo.
//
// Ordem de tentativa (a próxima entra se a anterior não existir ou falhar ao carregar):
//   1) arte "library_hero" da Steam (3840x1240, sem texto), se o jogo tem steam_app_id;
//   2) a primeira foto (screenshot) do jogo;
//   3) por último, a capa desfocada (feita pelo componente HeroArt, não está nesta lista).
// ============================================================

const STEAM_CDN = "https://cdn.cloudflare.steamstatic.com/steam/apps";

export function steamHeroUrl(steamAppId: number): string {
  return `${STEAM_CDN}/${steamAppId}/library_hero.jpg`;
}

// Arte larga principal do jogo, ou null se ele não tem nenhuma (só a capa desfocada)
export function heroUrl(game: Pick<Game, "steamAppId" | "screenshots">): string | null {
  return heroCandidates(game)[0] ?? null;
}

// Todas as opções de arte larga, na ordem de preferência
export function heroCandidates(game: Pick<Game, "steamAppId" | "screenshots">): string[] {
  const list: string[] = [];
  if (game.steamAppId) list.push(steamHeroUrl(game.steamAppId));
  if (game.screenshots[0]) list.push(game.screenshots[0]);
  return list;
}
