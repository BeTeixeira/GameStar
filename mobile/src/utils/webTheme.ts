import { useEffect } from "react";
import { Platform } from "react-native";
import { ThemeColors } from "../theme/colors";

// Só no site: passa as cores do tema para o CSS da página (barra de rolagem em
// public/index.html usa --gs-scroll e --gs-accent). No app não faz nada.
export function useWebThemeVars(colors: ThemeColors) {
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const root = document.documentElement.style;
    root.setProperty("--gs-scroll", colors.cardBorder);
    root.setProperty("--gs-accent", colors.accent);
    document.body.style.backgroundColor = colors.background;
  }, [colors.cardBorder, colors.accent, colors.background]);
}
