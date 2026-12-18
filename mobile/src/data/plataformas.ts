// Plataformas dos jogos, para o filtro do catálogo em duas etapas: grupo e plataforma.
// Cópia de backend/app/domain/game_platforms.py: mude as duas juntas.
import { Ionicons } from "@expo/vector-icons";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

export type PlatformGroup = {
  code: string;
  name: string;
  icon: IconName;
  platforms: { code: string; name: string }[];
};

// TEXTOS EDITÁVEIS — nomes que aparecem nos botões do filtro e no cadastro do jogo
export const PLATFORM_GROUPS: PlatformGroup[] = [
  {
    code: "pc",
    name: "PC",
    icon: "desktop-outline",
    platforms: [
      { code: "steam", name: "Steam" },
      { code: "epic", name: "Epic Games" },
      { code: "gog", name: "GOG" },
      { code: "pc-outras", name: "Outras lojas de PC" },
    ],
  },
  {
    code: "console",
    name: "Console",
    icon: "game-controller-outline",
    platforms: [
      { code: "playstation", name: "PlayStation" },
      { code: "xbox", name: "Xbox" },
      { code: "switch", name: "Nintendo Switch" },
      { code: "ds", name: "Nintendo DS / 3DS" },
      { code: "wii", name: "Wii / Wii U" },
      { code: "nintendo-classico", name: "Nintendo clássico" },
    ],
  },
  {
    code: "mobile",
    name: "Celular",
    icon: "phone-portrait-outline",
    platforms: [
      { code: "android", name: "Android" },
      { code: "ios", name: "iPhone (iOS)" },
    ],
  },
];

export function platformName(code: string): string {
  for (const group of PLATFORM_GROUPS) {
    const found = group.platforms.find((p) => p.code === code);
    if (found) return found.name;
  }
  return code;
}

// Filtro do catálogo: grupo escolhido (1ª etapa) e plataformas marcadas (2ª etapa).
// Sem plataforma marcada vale o grupo inteiro. Basta o jogo estar em uma delas.
export function matchesPlatforms(gamePlatforms: string[] | undefined, group: string, picked: string[]): boolean {
  if (!group) return true;
  const wanted = picked.length > 0 ? picked : PLATFORM_GROUPS.find((g) => g.code === group)?.platforms.map((p) => p.code) ?? [];
  return (gamePlatforms ?? []).some((p) => wanted.includes(p));
}
