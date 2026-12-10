import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ThemeColors } from "./colors";
import { themeById, themeColors } from "./themes";
import { AppThemeDef } from "../data/temas";
import { loadThemeId, saveThemeId } from "../services/preferences";

type ThemeContextValue = {
  colors: ThemeColors;
  theme: AppThemeDef; // tema inteiro (botão, claro/escuro) — veja src/data/temas.ts
  setThemeId: (id: string | null) => void; // null = tema padrão
};

const initial = themeById(null);
const ThemeContext = createContext<ThemeContextValue>({
  colors: themeColors(initial),
  theme: initial,
  setThemeId: () => {},
});

function valueFor(theme: AppThemeDef, setThemeId: (id: string | null) => void): ThemeContextValue {
  return { colors: themeColors(theme), theme, setThemeId };
}

// Tema do app inteiro: o que a pessoa equipou (sincronizado com a conta em _layout.tsx).
// Fica guardado no aparelho para o app já abrir com as cores certas.
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<string | null>(null);

  useEffect(() => {
    loadThemeId().then((saved) => saved && setThemeIdState(saved));
  }, []);

  const setThemeId = useCallback((id: string | null) => {
    setThemeIdState(id);
    saveThemeId(id);
  }, []);

  const value = useMemo(() => valueFor(themeById(themeId), setThemeId), [themeId, setThemeId]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Mostra um trecho com outro tema (ex.: prévia na loja, perfil de outra pessoa)
export function ThemeOverride({ themeId, children }: { themeId: string | null; children: React.ReactNode }) {
  const { setThemeId } = useContext(ThemeContext);
  const value = useMemo(() => valueFor(themeById(themeId), setThemeId), [themeId, setThemeId]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Hook usado em todas as telas/componentes para acessar as cores:
// const { colors } = useAppTheme();
export function useAppTheme() {
  return useContext(ThemeContext);
}
