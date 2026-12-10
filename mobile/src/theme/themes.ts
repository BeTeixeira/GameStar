import { AppThemeDef, DEFAULT_THEME_ID, THEMES } from "../data/temas";
import { palette, ThemeColors } from "./colors";

// ============================================================
// TEMAS → CORES DO APP
// Cada tema do design (src/data/temas.ts) tem 7 cores; aqui elas viram as chaves que as
// telas já usam (src/theme/colors.ts). O Ultravioleta continua com a paleta de sempre.
// ============================================================

const DEFAULT_THEME = THEMES.find((t) => t.id === DEFAULT_THEME_ID) ?? THEMES[0];

export function themeById(id: string | null | undefined): AppThemeDef {
  return THEMES.find((t) => t.id === id) ?? DEFAULT_THEME;
}

export const isHex = (c: string | null | undefined): c is string => !!c && /^#[0-9A-Fa-f]{6}$/.test(c);

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Mistura duas cores (t = 0 → a, t = 1 → b)
function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  const ch = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${ch(r1, r2)}${ch(g1, g2)}${ch(b1, b2)}`.toUpperCase();
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Cor de destaque: a do botão principal; botão vazado ou translúcido usa a borda ou o link.
// Ela também é usada em texto e ícone sobre o fundo: se ficar apagada (rosa claro no
// Sakura, por exemplo), usa o link do tema.
function accentOf(theme: AppThemeDef): string {
  const { fill, borderColor } = theme.button;
  const first = Array.isArray(fill) ? fill[0] : fill;
  const candidate = isHex(first) ? first : isHex(borderColor) ? borderColor : theme.colors.link;
  return contrast(candidate, theme.colors.background) < 3 ? theme.colors.link : candidate;
}

// Texto sobre a cor de destaque: o do design quando o botão é dessa cor; senão, pelo contraste
function onAccentOf(theme: AppThemeDef, accent: string): string {
  const { fill } = theme.button;
  const first = Array.isArray(fill) ? fill[0] : fill;
  if (first === accent) return theme.button.text;
  return luminance(accent) > 0.4 ? theme.colors.background : "#FFFFFF";
}

export function themeColors(theme: AppThemeDef): ThemeColors {
  if (theme.id === DEFAULT_THEME_ID) return palette;
  const c = theme.colors;
  const accent = accentOf(theme);
  const onAccent = onAccentOf(theme, accent);
  return {
    background: c.background,
    headerBackground: theme.light ? c.card : mix(c.background, "#000000", 0.35),
    card: c.card,
    cardBorder: c.line,
    textPrimary: c.text,
    textSecondary: c.textMuted,
    accent,
    onAccent,
    star: c.accent,
    pillActive: accent,
    pillInactive: c.card,
    pillTextActive: onAccent,
    pillTextInactive: c.textMuted,
    danger: theme.light ? "#DC2626" : palette.danger,
    success: theme.light ? "#15803D" : palette.success,
    inputBackground: theme.light ? c.background : mix(c.background, c.card, 0.5),
  };
}
