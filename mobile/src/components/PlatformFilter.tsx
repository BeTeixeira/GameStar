import React, { useMemo } from "react";
import { ScrollView, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { Game } from "../types";
import { PLATFORM_GROUPS } from "../data/plataformas";

type Props = {
  games: Game[]; // para contar quantos jogos tem em cada plataforma
  group: string; // "" = todas
  picked: string[]; // plataformas marcadas na 2ª etapa ([] = o grupo inteiro)
  onChange: (group: string, picked: string[]) => void;
};

// Filtro de plataformas do catálogo, em duas etapas:
//   1) grupo: Todas, PC, Console ou Celular (um de cada vez; tocar de novo volta para Todas);
//   2) com um grupo escolhido, aparecem as plataformas dele (Steam, Xbox, Switch...).
//      Dá para marcar mais de uma; o jogo aparece se estiver em qualquer uma delas.
// Só aparecem as plataformas que têm algum jogo (ou que já estão marcadas).
export default function PlatformFilter({ games, group, picked, onChange }: Props) {
  const { colors } = useAppTheme();

  const counts = useMemo(() => {
    const byPlatform = new Map<string, number>();
    for (const g of games) for (const p of g.platforms) byPlatform.set(p, (byPlatform.get(p) ?? 0) + 1);
    return byPlatform;
  }, [games]);

  const current = PLATFORM_GROUPS.find((g) => g.code === group);
  const options = (current?.platforms ?? []).filter((p) => counts.has(p.code) || picked.includes(p.code));

  const selectGroup = (code: string) => onChange(code === group ? "" : code, []);
  const togglePlatform = (code: string) =>
    onChange(group, picked.includes(code) ? picked.filter((p) => p !== code) : [...picked, code]);

  const pill = (key: string, label: string, on: boolean, onPress: () => void, icon?: React.ComponentProps<typeof Ionicons>["name"], count?: number) => (
    <TouchableOpacity
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={[styles.pill, { backgroundColor: on ? colors.pillActive : colors.pillInactive, borderColor: colors.cardBorder }]}
    >
      {on ? (
        <Ionicons name="checkmark" size={12} color={colors.pillTextActive} />
      ) : (
        icon && <Ionicons name={icon} size={12} color={colors.pillTextInactive} />
      )}
      <Text maxFontSizeMultiplier={1.3} style={[styles.label, { color: on ? colors.pillTextActive : colors.pillTextInactive }]}>
        {label}
        {count !== undefined ? `  ${count}` : ""}
      </Text>
    </TouchableOpacity>
  );

  return (
    <>
      {/* 1ª ETAPA — grupo. TEXTO EDITÁVEL: "Todas" */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
        {pill("todas", "Todas", !group, () => onChange("", []))}
        {PLATFORM_GROUPS.map((g) => pill(g.code, g.name, group === g.code, () => selectGroup(g.code), g.icon))}
      </ScrollView>

      {/* 2ª ETAPA — plataformas do grupo escolhido (pode marcar várias) */}
      {!!current && options.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
          {options.map((p) =>
            pill(p.code, p.name, picked.includes(p.code), () => togglePlatform(p.code), undefined, counts.get(p.code) ?? 0),
          )}
        </ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  // flexGrow 0 e flexShrink 0: a fileira não estica nem é espremida pela lista abaixo (flex: 1)
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: { gap: 6, paddingBottom: 8, alignItems: "center" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  label: { fontSize: 11, paddingVertical: 2 },
});
