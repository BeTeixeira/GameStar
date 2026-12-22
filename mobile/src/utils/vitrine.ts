import { Game, ImageCrop, LibraryStatus } from "../types";
import { gameGenres } from "./gameGenres";

// ============================================================
// ESCOLHAS DO CATÁLOGO DO SITE ("Vitrine"): o jogo em destaque, os três cartões menores
// e as prateleiras por categoria. Tudo feito com os jogos que o app já carrega.
//
// Sem as rotas /friends/playing e /games/trending na API (plano B do guia):
//   - destaque: um jogo com arte larga, trocado uma vez por dia. Primeiro entre os jogos da
//     lista do usuário (Jogando, Zerei, Depois), que são os que os amigos costumam ter
//     jogado; sem lista, entre os lançamentos mais recentes;
//   - "Mais comentado" vira "Na sua lista" (um jogo marcado como Jogar depois).
// ============================================================

// Quantos jogos recentes entram no sorteio do destaque do dia
const SPOTLIGHT_POOL = 15;

const byReleaseDesc = (a: Game, b: Game) => (b.releaseDate ?? "").localeCompare(a.releaseDate ?? "");

// Número do dia (muda à meia-noite), para o destaque ficar o mesmo o dia inteiro
export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

export function pickSpotlight(games: Game[], today: Date = new Date(), preferredIds: string[] = []): Game | null {
  return pickSpotlights(games, today, preferredIds, 1)[0] ?? null;
}

// Vários destaques para o carrossel do topo (setas ‹ ›). O primeiro é o destaque do dia;
// depois vêm os outros da lista do usuário e, se faltar, lançamentos com arte larga.
export function pickSpotlights(
  games: Game[],
  today: Date = new Date(),
  preferredIds: string[] = [],
  count = 6
): Game[] {
  const withArt = games.filter((g) => g.steamAppId || g.screenshots.length > 0);
  const preferred = withArt.filter((g) => preferredIds.includes(g.id));
  const recent = (list: Game[]) => list.slice().sort(byReleaseDesc).slice(0, SPOTLIGHT_POOL);
  const rotate = (list: Game[]) => {
    if (list.length === 0) return list;
    const start = dayNumber(today) % list.length;
    return [...list.slice(start), ...list.slice(0, start)];
  };
  const first = rotate(recent(preferred.length > 0 ? preferred : withArt.length > 0 ? withArt : games));
  const used = new Set(first.map((g) => g.id));
  const extra = rotate(recent(withArt.filter((g) => !used.has(g.id))));
  return [...first, ...extra].slice(0, count);
}

// Lançamento: o jogo com a data de lançamento mais recente que já saiu
export function latestRelease(games: Game[], exclude: string[] = [], today: Date = new Date()): Game | null {
  const iso = today.toISOString().slice(0, 10);
  const released = games.filter((g) => g.releaseDate && g.releaseDate <= iso && !exclude.includes(g.id));
  return released.sort(byReleaseDesc)[0] ?? null;
}

// Primeiro jogo da lista do usuário com o status pedido (ex.: "playing")
export function firstWithStatus(
  games: Game[],
  statuses: Record<string, LibraryStatus>,
  status: LibraryStatus,
  exclude: string[] = []
): Game | null {
  return games.find((g) => statuses[g.id] === status && !exclude.includes(g.id)) ?? null;
}

export type Shelf = { title: string; category: string | null; genre: string | null; games: Game[] };

// Prateleiras: uma por categoria (as com mais jogos primeiro). Jogos sem categoria
// entram pelo primeiro gênero. Cada prateleira tem até `perShelf` capas, com capa primeiro.
export function buildShelves(games: Game[], perShelf: number, maxShelves = 8): Shelf[] {
  const groups = new Map<string, { category: string | null; genre: string | null; games: Game[] }>();
  for (const g of games) {
    const category = g.category || null;
    const genre = category ? null : (gameGenres(g)[0] ?? null);
    const key = category ?? genre;
    if (!key) continue;
    const id = category ? `c:${category}` : `g:${genre}`;
    if (!groups.has(id)) groups.set(id, { category, genre, games: [] });
    groups.get(id)!.games.push(g);
  }
  return [...groups.values()]
    .filter((s) => s.games.length >= 3)
    .sort((a, b) => b.games.length - a.games.length)
    .slice(0, maxShelves)
    .map((s) => ({
      title: (s.category ?? s.genre) as string,
      category: s.category,
      genre: s.genre,
      games: s.games
        .slice()
        .sort((a, b) => Number(!!b.image) - Number(!!a.image) || byReleaseDesc(a, b))
        .slice(0, perShelf),
    }));
}

// ------------------------------------------------------------
// ATIVIDADE DOS AMIGOS (cartões ao lado do destaque): o que os amigos avaliaram ou
// colocaram na lista, do mais recente para o mais antigo. Um item por amigo e jogo
// (a avaliação ganha da lista, por dizer mais).
// ------------------------------------------------------------
export type FriendActivity = {
  key: string;
  friend: { id: string; username: string; avatarUrl: string | null; avatarCrop: ImageCrop | null };
  gameId: string;
  kind: "review" | LibraryStatus;
  rating: number | null; // 1–5 estrelas, só nas avaliações
  date: string; // ISO
};

export type FriendActivitySource = {
  friend: FriendActivity["friend"];
  library: { game_id: string; status: LibraryStatus; updated_at: string }[];
  reviews: { game_id: string; rating: number; created_at: string }[];
};

export function buildFriendsActivity(sources: FriendActivitySource[], knownGameIds: Set<string>, max = 24): FriendActivity[] {
  const byKey = new Map<string, FriendActivity>();
  for (const { friend, library, reviews } of sources) {
    for (const r of reviews) {
      if (!knownGameIds.has(r.game_id)) continue;
      const key = `${friend.id}:${r.game_id}`;
      byKey.set(key, { key, friend, gameId: r.game_id, kind: "review", rating: Math.round(r.rating / 2), date: r.created_at });
    }
    for (const e of library) {
      if (!knownGameIds.has(e.game_id) || e.status === "disliked") continue;
      const key = `${friend.id}:${e.game_id}`;
      if (byKey.has(key)) continue;
      byKey.set(key, { key, friend, gameId: e.game_id, kind: e.status, rating: null, date: e.updated_at });
    }
  }
  return [...byKey.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, max);
}
