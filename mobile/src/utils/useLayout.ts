import { Platform, PressableStateCallbackType, useWindowDimensions } from "react-native";

// ============================================================
// TAMANHO DA TELA — decide entre o layout do app e o do site.
//
//   phone   → menos de 768 px: exatamente o app (TopBar em cima, abas embaixo);
//   tablet  → 768 a 1199 px: cabeçalho do site (WebHeader), conteúdo com 5 capas por linha;
//   desktop → 1200 px ou mais: cabeçalho do site e as telas largas.
//
// No celular (Android/iOS nativo) é sempre "phone": nada muda no app.
// ============================================================

export type Layout = "phone" | "tablet" | "desktop";

export const TABLET_MIN_WIDTH = 768;
export const DESKTOP_MIN_WIDTH = 1200;
// Largura máxima do conteúdo no site (Feed, Lista, Amigos, Loja e o miolo das telas largas)
export const WEB_CONTENT_MAX_WIDTH = 1180;

export function layoutForWidth(width: number, os: string = Platform.OS): Layout {
  if (os !== "web") return "phone";
  if (width >= DESKTOP_MIN_WIDTH) return "desktop";
  if (width >= TABLET_MIN_WIDTH) return "tablet";
  return "phone";
}

export function useLayout(): Layout {
  const { width } = useWindowDimensions();
  return layoutForWidth(width);
}

// Atalho: true no site em tela de tablet ou computador (cabeçalho no topo, sem abas embaixo)
export function useIsWide(): boolean {
  return useLayout() !== "phone";
}

// Estado do Pressable no navegador: além de "pressed", o react-native-web informa "hovered"
// (mouse em cima). No celular hovered nunca vem.
export type WebPressState = PressableStateCallbackType & { hovered?: boolean };
