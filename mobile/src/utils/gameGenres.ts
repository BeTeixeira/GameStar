import { Game } from "../types";

// Gêneros da Steam ficam juntos no campo genre ("Ação, Aventura, RPG")
export function gameGenres(g: Pick<Game, "genre">): string[] {
  return g.genre
    .split(/[,/]/)
    .map((x) => x.trim())
    .filter(Boolean);
}
