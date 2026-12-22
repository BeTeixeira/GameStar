import { useEffect, useState } from "react";
import { api } from "./api";
import { ApiFriend, ApiLibraryEntry, ApiReview } from "../types";
import { buildFriendsActivity, FriendActivity, FriendActivitySource } from "../utils/vitrine";

// Quantos amigos entram na busca da atividade (cada um custa duas chamadas à API)
const MAX_FRIENDS = 12;

// ============================================================
// ATIVIDADE DOS AMIGOS para o catálogo do site, montada com rotas que já existem:
//   GET /api/v1/friends, GET /api/v1/library/users/{id} e GET /api/v1/reviews/user/{id}.
// Amigo que escondeu as listas (403) só entra com as avaliações.
// Enquanto carrega devolve null; sem amigos ou sem atividade, lista vazia.
// ============================================================
export function useFriendsActivity(knownGameIds: Set<string>): FriendActivity[] | null {
  const [items, setItems] = useState<FriendActivity[] | null>(null);

  useEffect(() => {
    if (knownGameIds.size === 0) return;
    let alive = true;
    (async () => {
      try {
        const friends = (await api.get<ApiFriend[]>("/api/v1/friends")).slice(0, MAX_FRIENDS);
        const sources: FriendActivitySource[] = await Promise.all(
          friends.map(async ({ user }) => {
            const [library, reviews] = await Promise.all([
              api.get<ApiLibraryEntry[]>(`/api/v1/library/users/${user.id}`).catch(() => []),
              api.get<ApiReview[]>(`/api/v1/reviews/user/${user.id}?limit=10`).catch(() => []),
            ]);
            return {
              friend: { id: user.id, username: user.username, avatarUrl: user.avatar_url ?? null, avatarCrop: user.avatar_crop ?? null },
              library,
              reviews,
            };
          })
        );
        if (alive) setItems(buildFriendsActivity(sources, knownGameIds));
      } catch {
        if (alive) setItems([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [knownGameIds]);

  return items;
}
