import type { ApiGameFriendsSummary, FriendSuggestion } from "../types";

// ============================================================
// TEXTOS E REGRAS das seções sociais (Feed, Catálogo, página do jogo e Amigos).
// TEXTOS EDITÁVEIS
// ============================================================

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// Nota em estrelas para mostrar ("4,6")
export const formatStars = (stars: number) => stars.toFixed(1).replace(".", ",");

// "há 3 dias". A API manda a hora em UTC, às vezes sem o "Z" no fim.
export function sinceLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : `${iso}Z`);
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (!(minutes >= 1)) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `há ${plural(days, "dia", "dias")}`;
  if (days < 30) return `há ${plural(Math.floor(days / 7), "semana", "semanas")}`;
  if (days < 365) return `há ${plural(Math.floor(days / 30), "mês", "meses")}`;
  return `há ${plural(Math.floor(days / 365), "ano", "anos")}`;
}

// null = nada a mostrar (nenhum em comum, pedido enviado ou API antiga)
export function mutualLabel(count: number | null | undefined): string | null {
  return count ? plural(count, "amigo em comum", "amigos em comum") : null;
}

export function suggestionReason(s: Pick<FriendSuggestion, "kind" | "mutualCount" | "sharedGames">): string {
  if (s.kind === "friend") return mutualLabel(s.mutualCount) ?? "Amigo de um amigo";
  return `Especialista · analisou ${plural(s.sharedGames, "jogo", "jogos")} da sua lista`;
}

// "4 amigos jogaram · média 4,6 · Rafa e Cauê zeraram"
export function friendsLine(summary: ApiGameFriendsSummary): string {
  const parts = [plural(summary.friend_count, "amigo jogou", "amigos jogaram")];
  if (summary.friend_average !== null) parts.push(`média ${formatStars(summary.friend_average / 2)}`);
  const names = (summary.completed_by ?? []).map((f) => f.display_name || f.username);
  const total = summary.completed_count ?? 0;
  if (names.length > 0) {
    const others = total - names.length;
    const who = others > 0 ? `${names.join(", ")} e mais ${others}` : names.join(" e ");
    parts.push(`${who} ${total === 1 ? "zerou" : "zeraram"}`);
  } else if (summary.playing_now > 0) parts.push(`${summary.playing_now} jogando agora`);
  return parts.join(" · ");
}

// Convite "Você está jogando X" no Feed: depois do 3º cartão da primeira página
export const PLAYING_INVITE_AFTER = 3;
export function withPlayingInvite<T>(items: T[], invite: T): T[] {
  if (items.length === 0) return items;
  const at = Math.min(PLAYING_INVITE_AFTER, items.length);
  return [...items.slice(0, at), invite, ...items.slice(at)];
}

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

// Busca de amigos pelo nome, sem diferenciar acento nem maiúscula ("@rafa" também vale)
export function searchPeople<T>(people: T[], query: string, nameOf: (person: T) => string): T[] {
  const wanted = fold(query).replace(/^@/, "");
  return wanted ? people.filter((p) => fold(nameOf(p)).includes(wanted)) : people;
}
