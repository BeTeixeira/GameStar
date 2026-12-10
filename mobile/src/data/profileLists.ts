import { LibraryStatus } from "../types";

// LISTAS DE JOGOS NO PERFIL (tela "Jogos de <nome>" e selos dos destaques). TEXTO EDITÁVEL.
export const PROFILE_LISTS: { status: LibraryStatus; tab: string; badge: string }[] = [
  { status: "playing", tab: "Jogando", badge: "Jogando" },
  { status: "completed", tab: "Zerados", badge: "Zerado" },
  { status: "plan_to_play", tab: "Quero jogar", badge: "Quero jogar" },
  { status: "disliked", tab: "Não gostei", badge: "Não gostei" },
];

export function listBadge(status: LibraryStatus | undefined): string | null {
  return PROFILE_LISTS.find((list) => list.status === status)?.badge ?? null;
}
