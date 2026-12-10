// TEMAS DO APP — 15 temas (material do design: temas.ts e temas-cores.md).
// tier: free = todo mundo tem; store = resgatado na loja (os de "conquista" também).
// Os ids precisam existir também na API (backend/app/domain/cosmetic_catalog.py).
// As cores daqui viram as cores do app em src/theme/themes.ts.

export type ThemeTier = "free" | "store";

export type AppThemeDef = {
  id: string;
  name: string; // TEXTO EDITÁVEL
  description: string; // TEXTO EDITÁVEL
  tier: ThemeTier;
  light: boolean; // tema claro: barra de status escura
  colors: { background: string; card: string; line: string; accent: string; link: string; text: string; textMuted: string };
  // Botão principal. fill: cor, "transparent" ou lista de cores do degradê
  button: { radius: number; fill: string | string[]; angle: number; text: string; borderWidth: number; borderColor: string | null; glow: string | null };
};

export const THEMES: AppThemeDef[] = [
  {
    id: "uv",
    name: "Ultravioleta",
    description: "O tema atual do app",
    tier: "free",
    light: false,
    colors: { background: "#0D0919", card: "#17112B", line: "#2E2556", accent: "#F5C451", link: "#B79CFF", text: "#F4F0FF", textMuted: "#B3A9D6" },
    button: { radius: 999, fill: ["#8B5CF6", "#6D3CE0"], angle: 135, text: "#FFFFFF", borderWidth: 0, borderColor: null, glow: "rgba(139,92,246,.45)" },
  },
  {
    id: "neon",
    name: "Neon Ciano",
    description: "Contorno luminoso, sem preenchimento",
    tier: "store",
    light: false,
    colors: { background: "#04101A", card: "#08202E", line: "#0E4057", accent: "#FDE047", link: "#22D3EE", text: "#E6FBFF", textMuted: "#8BC5D6" },
    button: { radius: 10, fill: "transparent", angle: 0, text: "#7DF0FF", borderWidth: 2.0, borderColor: "#22D3EE", glow: "rgba(34,211,238,.6)" },
  },
  {
    id: "esm",
    name: "Esmeralda",
    description: "Verde de floresta, botões macios",
    tier: "store",
    light: false,
    colors: { background: "#06130E", card: "#0D2219", line: "#1B4332", accent: "#FDE68A", link: "#6EE7B7", text: "#ECFDF5", textMuted: "#9BC8B4" },
    button: { radius: 14, fill: ["#34D399", "#059669"], angle: 135, text: "#04281B", borderWidth: 0, borderColor: null, glow: "rgba(52,211,153,.4)" },
  },
  {
    id: "brasa",
    name: "Brasa",
    description: "Laranja e vermelho, bem quente",
    tier: "store",
    light: false,
    colors: { background: "#140806", card: "#24100B", line: "#4A2016", accent: "#FDE047", link: "#FDBA74", text: "#FFF1E8", textMuted: "#D2A793" },
    button: { radius: 12, fill: ["#FB923C", "#F43F5E"], angle: 135, text: "#FFFFFF", borderWidth: 0, borderColor: null, glow: "rgba(244,63,94,.45)" },
  },
  {
    id: "oceano",
    name: "Oceano",
    description: "Azul profundo com botões em pílula",
    tier: "store",
    light: false,
    colors: { background: "#04101F", card: "#0A2038", line: "#123A63", accent: "#FDE68A", link: "#7DD3FC", text: "#EAF4FF", textMuted: "#93B5D6" },
    button: { radius: 999, fill: ["#60A5FA", "#0E7490"], angle: 135, text: "#FFFFFF", borderWidth: 0, borderColor: null, glow: "rgba(96,165,250,.4)" },
  },
  {
    id: "claro",
    name: "Claro",
    description: "Para quem prefere fundo branco",
    tier: "free",
    light: true,
    colors: { background: "#F6F3FF", card: "#FFFFFF", line: "#E2DAF7", accent: "#F59E0B", link: "#7C3AED", text: "#1E1538", textMuted: "#6B5F8F" },
    button: { radius: 12, fill: "#7C3AED", angle: 0, text: "#FFFFFF", borderWidth: 0, borderColor: null, glow: "rgba(124,58,237,.25)" },
  },
  {
    id: "synth",
    name: "Synthwave",
    description: "Rosa e roxo anos 80",
    tier: "store",
    light: false,
    colors: { background: "#12041F", card: "#230A3A", line: "#4C1D7A", accent: "#FDE047", link: "#F9A8D4", text: "#FDF2FF", textMuted: "#C9A3D9" },
    button: { radius: 6, fill: ["#F472B6", "#8B5CF6"], angle: 90, text: "#FFFFFF", borderWidth: 0, borderColor: null, glow: "rgba(244,114,182,.6)" },
  },
  {
    id: "flor",
    name: "Floresta",
    description: "Verde musgo e madeira",
    tier: "store",
    light: false,
    colors: { background: "#0E140B", card: "#1A2314", line: "#34452A", accent: "#E7C46B", link: "#A3D16B", text: "#F1F8E3", textMuted: "#A9B995" },
    button: { radius: 10, fill: ["#6B9A3F", "#3F6B2A"], angle: 180, text: "#F1F8E3", borderWidth: 2.0, borderColor: "#20361A", glow: "rgba(255,255,255,.25)" },
  },
  {
    id: "gelo",
    name: "Gelo",
    description: "Botões de vidro, azul gelado",
    tier: "store",
    light: false,
    colors: { background: "#071420", card: "#0E2236", line: "#1D4466", accent: "#BAE6FD", link: "#7DD3FC", text: "#EAF8FF", textMuted: "#8FB4CC" },
    button: { radius: 14, fill: ["rgba(186,230,253,.35)", "rgba(56,189,248,.2)"], angle: 180, text: "#E0F7FF", borderWidth: 1.5, borderColor: "rgba(186,230,253,.7)", glow: "rgba(125,211,252,.35)" },
  },
  {
    id: "ouro",
    name: "Ouro Real",
    description: "Preto e dourado, cantos retos",
    tier: "store",
    light: false,
    colors: { background: "#0B0904", card: "#17130A", line: "#4A3A12", accent: "#F5C451", link: "#F5C451", text: "#FFF6DC", textMuted: "#BFAE80" },
    button: { radius: 4, fill: ["#F5C451", "#C98A1A"], angle: 135, text: "#2A1A00", borderWidth: 1.0, borderColor: "#FFE9A8", glow: "rgba(245,196,81,.35)" },
  },
  {
    id: "sakura",
    name: "Sakura",
    description: "Rosa claro e delicado",
    tier: "store",
    light: true,
    colors: { background: "#FFF5F8", card: "#FFFFFF", line: "#F7D4E0", accent: "#F59E0B", link: "#DB2777", text: "#4A1D33", textMuted: "#9A6A82" },
    button: { radius: 999, fill: ["#F9A8D4", "#F472B6"], angle: 135, text: "#FFFFFF", borderWidth: 0, borderColor: null, glow: "rgba(244,114,182,.35)" },
  },
  {
    id: "arcade",
    name: "Arcade",
    description: "Pixel, borda grossa e sombra dura",
    tier: "store",
    light: false,
    colors: { background: "#1A1033", card: "#241848", line: "#5B3FD1", accent: "#FDE047", link: "#FDE047", text: "#F4F0FF", textMuted: "#B8A8F0" },
    button: { radius: 0, fill: "#FDE047", angle: 0, text: "#1A1033", borderWidth: 3.0, borderColor: "#000", glow: null },
  },
  {
    id: "vamp",
    name: "Vampiro",
    description: "Vermelho sangue sobre preto",
    tier: "store",
    light: false,
    colors: { background: "#0F0306", card: "#1E070D", line: "#4A0F1C", accent: "#FCA5A5", link: "#F87171", text: "#FFE9EC", textMuted: "#C99AA2" },
    button: { radius: 8, fill: ["#B91C1C", "#7F1D1D"], angle: 180, text: "#FEE2E2", borderWidth: 1.0, borderColor: "#F87171", glow: "rgba(185,28,28,.5)" },
  },
  {
    id: "contr",
    name: "Alto contraste",
    description: "Máxima legibilidade (acessibilidade)",
    tier: "free",
    light: false,
    colors: { background: "#000000", card: "#0A0A0A", line: "#FFFFFF", accent: "#FFE600", link: "#FFE600", text: "#FFFFFF", textMuted: "#E5E5E5" },
    button: { radius: 8, fill: "#FFE600", angle: 0, text: "#000000", borderWidth: 3.0, borderColor: "#FFFFFF", glow: null },
  },
  {
    id: "cosmos",
    name: "Cosmos",
    description: "Galáxia com botões de vidro roxo",
    tier: "store",
    light: false,
    colors: { background: "#080A22", card: "#12163A", line: "#2B3280", accent: "#FDE68A", link: "#A5B4FC", text: "#EEF0FF", textMuted: "#9CA3D9" },
    button: { radius: 999, fill: ["#6366F1", "#A855F7"], angle: 135, text: "#FFFFFF", borderWidth: 1.5, borderColor: "rgba(255,255,255,.35)", glow: "rgba(129,140,248,.55)" },
  },
];

export const DEFAULT_THEME_ID = "uv";
