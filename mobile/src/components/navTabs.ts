import { Ionicons } from "@expo/vector-icons";

// ============================================================
// LISTAS DE ABAS — usadas pela barra de baixo do app (BottomTabs) e pelos
// atalhos do cabeçalho do site (WebHeader). Editar aqui muda os dois.
//
// COMO EDITAR:
//   - Para mudar nome, ícone ou destino de uma aba, edite as listas abaixo.
//   - "path" é o caminho da tela (arquivo dentro de src/app).
//   - "active" diz quando a aba aparece destacada (inclui telas "filhas",
//     como /admin/conta/123 que pertence à aba Contas).
//   - "badge" (opcional) mostra um contador vermelho na aba.
// ============================================================

export type Tab = {
  label: string; // TEXTO EDITÁVEL
  icon: keyof typeof Ionicons.glyphMap;
  path: string;
  active: (pathname: string) => boolean;
  badge?: number;
};

const is = (pathname: string, base: string) => pathname === base || pathname.startsWith(base + "/");

// ABAS DA CONTA NORMAL
export const USER_TABS: Tab[] = [
  { label: "Catálogo", icon: "game-controller-outline", path: "/", active: (p) => p === "/" },
  { label: "Feed", icon: "albums-outline", path: "/feed", active: (p) => is(p, "/feed") },
  { label: "Lista", icon: "star-outline", path: "/biblioteca", active: (p) => is(p, "/biblioteca") },
  { label: "Amigos", icon: "people-outline", path: "/amigos", active: (p) => is(p, "/amigos") },
  { label: "Loja", icon: "bag-handle-outline", path: "/loja", active: (p) => is(p, "/loja") },
  {
    label: "Perfil",
    icon: "person-outline",
    path: "/perfil",
    active: (p) => is(p, "/perfil") || is(p, "/pedir-especialista") || is(p, "/badges"),
  },
];

// ABAS DO MODERADOR (as da conta normal + Moderação; o contador de pendentes entra no "badge")
export const MODERATOR_TABS: Tab[] = [
  ...USER_TABS,
  { label: "Moderação", icon: "flag-outline", path: "/moderacao", active: (p) => is(p, "/moderacao") },
];

// ABAS DO ESPECIALISTA
export const EXPERT_TABS: Tab[] = [
  { label: "Painel", icon: "grid-outline", path: "/especialista", active: (p) => p === "/especialista" },
  { label: "Catálogo", icon: "game-controller-outline", path: "/especialista/catalogo", active: (p) => is(p, "/especialista/catalogo") },
  {
    label: "Análises",
    icon: "list-outline",
    path: "/especialista/analises",
    active: (p) => is(p, "/especialista/analises") || is(p, "/especialista/nova-analise"),
  },
  { label: "Seguidores", icon: "heart-outline", path: "/especialista/seguidores", active: (p) => is(p, "/especialista/seguidores") },
  { label: "Loja", icon: "bag-handle-outline", path: "/loja", active: (p) => is(p, "/loja") },
  { label: "Perfil", icon: "person-outline", path: "/perfil", active: (p) => is(p, "/perfil") || is(p, "/perfil-publico") },
];

// ABAS DO ADMIN
export const ADMIN_TABS: Tab[] = [
  { label: "Geral", icon: "speedometer-outline", path: "/admin", active: (p) => p === "/admin" },
  { label: "Jogos", icon: "game-controller-outline", path: "/admin/jogos", active: (p) => is(p, "/admin/jogos") || is(p, "/admin/jogo") },
  {
    label: "Contas",
    icon: "people-outline",
    path: "/admin/contas",
    active: (p) => is(p, "/admin/contas") || is(p, "/admin/conta") || is(p, "/admin/especialistas"),
  },
  { label: "Moderação", icon: "flag-outline", path: "/admin/moderacao", active: (p) => is(p, "/admin/moderacao") },
  { label: "Pedidos", icon: "mail-outline", path: "/admin/pedidos", active: (p) => is(p, "/admin/pedidos") || is(p, "/admin/pedido") },
];

type Roles = { isAdmin: boolean; isModerator: boolean; isExpert: boolean };

// Abas do tipo de conta: admin, moderador, especialista ou conta normal
export function tabsFor({ isAdmin, isModerator, isExpert }: Roles): Tab[] {
  return isAdmin ? ADMIN_TABS : isModerator ? MODERATOR_TABS : isExpert ? EXPERT_TABS : USER_TABS;
}
