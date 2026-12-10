import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

// ============================================================
// PREFERÊNCIAS DO APARELHO (não vão para o servidor)
// Mesmo esquema da sessão: secure-store no celular, localStorage na web.
// Falhas nunca travam o app: no pior caso, volta para o padrão.
// ============================================================

export type CatalogLayout = "list" | "grid";

const CATALOG_LAYOUT_KEY = "gamestar.catalog.layout";

export async function loadCatalogLayout(): Promise<CatalogLayout> {
  try {
    const value =
      Platform.OS === "web"
        ? globalThis.localStorage?.getItem(CATALOG_LAYOUT_KEY)
        : await SecureStore.getItemAsync(CATALOG_LAYOUT_KEY);
    return value === "grid" ? "grid" : "list";
  } catch {
    return "list";
  }
}

// Convites para avaliar no Feed: ligados por padrão
const FEED_INVITES_KEY = "gamestar.feed.invites";

export async function loadFeedInvites(): Promise<boolean> {
  try {
    const value =
      Platform.OS === "web"
        ? globalThis.localStorage?.getItem(FEED_INVITES_KEY)
        : await SecureStore.getItemAsync(FEED_INVITES_KEY);
    return value !== "off";
  } catch {
    return true;
  }
}

export async function saveFeedInvites(enabled: boolean): Promise<void> {
  const value = enabled ? "on" : "off";
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(FEED_INVITES_KEY, value);
    else await SecureStore.setItemAsync(FEED_INVITES_KEY, value);
  } catch {
    // sem armazenamento: a escolha vale só enquanto o app estiver aberto
  }
}

export async function saveCatalogLayout(layout: CatalogLayout): Promise<void> {
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(CATALOG_LAYOUT_KEY, layout);
    else await SecureStore.setItemAsync(CATALOG_LAYOUT_KEY, layout);
  } catch {
    // sem armazenamento: a escolha vale só enquanto o app estiver aberto
  }
}

// Tema equipado: a conta é quem manda; a cópia aqui só evita o app abrir com as cores erradas
const THEME_KEY = "gamestar.theme";

export async function loadThemeId(): Promise<string | null> {
  try {
    return Platform.OS === "web"
      ? (globalThis.localStorage?.getItem(THEME_KEY) ?? null)
      : await SecureStore.getItemAsync(THEME_KEY);
  } catch {
    return null;
  }
}

export async function saveThemeId(id: string | null): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (id) globalThis.localStorage?.setItem(THEME_KEY, id);
      else globalThis.localStorage?.removeItem(THEME_KEY);
    } else if (id) await SecureStore.setItemAsync(THEME_KEY, id);
    else await SecureStore.deleteItemAsync(THEME_KEY);
  } catch {
    // sem armazenamento: o tema volta a ser lido da conta ao abrir o app
  }
}
