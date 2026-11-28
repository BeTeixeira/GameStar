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

export async function saveCatalogLayout(layout: CatalogLayout): Promise<void> {
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(CATALOG_LAYOUT_KEY, layout);
    else await SecureStore.setItemAsync(CATALOG_LAYOUT_KEY, layout);
  } catch {
    // sem armazenamento: a escolha vale só enquanto o app estiver aberto
  }
}
