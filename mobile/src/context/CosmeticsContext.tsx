import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, ApiError } from "../services/api";
import { useAuth } from "./AuthContext";
import { useAppTheme } from "../theme/ThemeContext";

// ============================================================
// PERSONALIZAÇÃO DA CONTA — tema, borda, estilo de nome e combos.
// Tudo fica salvo na API (backend/app/api/v1/endpoints/cosmetics.py).
//
// - owned: itens resgatados na loja, como "theme:neon" (os grátis já são de todo mundo).
// - O que está equipado vem da conta: user.themeId, user.borderId, user.nameStyleId.
// - redeem(kind, id): resgata. FASE DE TESTES: todo resgate é gratuito.
// - equip({...}): troca o que está equipado (null = padrão do app).
// ============================================================

export type CosmeticKind = "theme" | "border" | "name" | "combo";
export type EquippedCosmetics = { theme_id: string | null; border_id: string | null; name_style_id: string | null };

type ApiCosmeticCollection = {
  owned: { kind: CosmeticKind; item_id: string; redeemed_at: string }[];
  equipped: EquippedCosmetics;
};

type CosmeticsContextValue = {
  owned: Set<string>;
  equipped: EquippedCosmetics;
  loaded: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  isOwned: (kind: CosmeticKind, id: string, tier: "free" | "store") => boolean;
  redeem: (kind: CosmeticKind, id: string) => Promise<void>;
  equip: (changes: Partial<EquippedCosmetics>) => Promise<void>;
};

const NONE: EquippedCosmetics = { theme_id: null, border_id: null, name_style_id: null };
const key = (kind: CosmeticKind, id: string) => `${kind}:${id}`;

const CosmeticsContext = createContext<CosmeticsContextValue | null>(null);

export function CosmeticsProvider({ children }: { children: React.ReactNode }) {
  const { user, refreshMe } = useAuth();
  const { setThemeId } = useAppTheme();
  const userId = user?.id ?? null;
  const [owned, setOwned] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const equipped: EquippedCosmetics = useMemo(
    () => (user ? { theme_id: user.themeId, border_id: user.borderId, name_style_id: user.nameStyleId } : NONE),
    [user]
  );

  const apply = useCallback((collection: ApiCosmeticCollection) => {
    setOwned(new Set(collection.owned.map((item) => key(item.kind, item.item_id))));
  }, []);

  const refresh = useCallback(async () => {
    try {
      apply(await api.get<ApiCosmeticCollection>("/api/v1/cosmetics/me"));
      setError(null);
    } catch {
      setError("Não foi possível carregar seus itens.");
    } finally {
      setLoaded(true);
    }
  }, [apply]);

  useEffect(() => {
    setOwned(new Set());
    setLoaded(false);
    if (userId) refresh();
  }, [userId, refresh]);

  const isOwned = useCallback(
    (kind: CosmeticKind, id: string, tier: "free" | "store") => tier === "free" || owned.has(key(kind, id)),
    [owned]
  );

  const redeem = useCallback(
    async (kind: CosmeticKind, id: string) => {
      try {
        apply(await api.post<ApiCosmeticCollection>(`/api/v1/cosmetics/${kind}/${encodeURIComponent(id)}/redeem`, {}));
      } catch (err) {
        // 409 = a conta já tinha o item (ex.: resgatado em outro aparelho): só sincroniza
        if (err instanceof ApiError && err.status === 409) return refresh();
        throw new Error(
          err instanceof ApiError && err.status === 404
            ? "Este item não existe mais na loja."
            : "Não foi possível resgatar o item. Tente de novo."
        );
      }
    },
    [apply, refresh]
  );

  const equip = useCallback(
    async (changes: Partial<EquippedCosmetics>) => {
      const next = { ...equipped, ...changes };
      try {
        apply(await api.put<ApiCosmeticCollection>("/api/v1/cosmetics/me/equipped", next));
        if ("theme_id" in changes) setThemeId(next.theme_id); // troca as cores na hora
        await refreshMe();
      } catch {
        await refresh();
        throw new Error("Não foi possível salvar. Tente de novo.");
      }
    },
    [equipped, apply, refresh, refreshMe, setThemeId]
  );

  const value = useMemo(
    () => ({ owned, equipped, loaded, error, refresh, isOwned, redeem, equip }),
    [owned, equipped, loaded, error, refresh, isOwned, redeem, equip]
  );
  return <CosmeticsContext.Provider value={value}>{children}</CosmeticsContext.Provider>;
}

export function useCosmetics(): CosmeticsContextValue {
  const ctx = useContext(CosmeticsContext);
  if (!ctx) throw new Error("useCosmetics precisa estar dentro de <CosmeticsProvider>");
  return ctx;
}
