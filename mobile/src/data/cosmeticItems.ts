import { CosmeticKind } from "../context/CosmeticsContext";
import { THEMES } from "./temas";
import { BORDERS, COMBOS, CosmeticTier, NAME_STYLES } from "./personalizacao";

// Lista única dos itens de personalização, no formato que a loja e "Personalizar" mostram.
export type CosmeticItem = { kind: CosmeticKind; id: string; name: string; description: string; tier: CosmeticTier };

// TEXTO EDITÁVEL — nome de cada tipo no singular
export const KIND_LABELS: Record<CosmeticKind, string> = {
  theme: "Tema",
  border: "Borda",
  name: "Estilo de nome",
  combo: "Combo",
};

export function cosmeticItems(kind: CosmeticKind): CosmeticItem[] {
  switch (kind) {
    case "theme":
      return THEMES.map((t) => ({ kind, id: t.id, name: t.name, description: t.description, tier: t.tier }));
    case "border":
      return BORDERS.map((b) => ({ kind, id: b.id, name: b.name, description: b.description, tier: b.tier }));
    case "name":
      // os estilos exclusivos de combo só aparecem nos combos
      return NAME_STYLES.filter((n) => !n.id.startsWith("combo-")).map((n) => ({
        kind,
        id: n.id,
        name: n.name,
        description: n.note,
        tier: n.tier,
      }));
    case "combo":
      return COMBOS.map((c) => {
        const border = BORDERS.find((b) => b.id === c.borderId)?.name ?? c.borderId;
        return { kind, id: c.id, name: c.name, description: `Borda ${border} + nome combinando`, tier: "store" as const };
      });
  }
}

export function comboById(id: string) {
  return COMBOS.find((c) => c.id === id);
}
