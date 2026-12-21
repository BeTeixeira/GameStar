import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useAppTheme } from "../../theme/ThemeContext";

// Abas "Comentários | Amigos (N)" da página do jogo. A aba ativa tem sublinhado e
// texto em negrito (não só a cor).
// No site em tela larga (wide) entram também "Notas" e "Sinopse", alinhadas à esquerda,
// e "Comentários" mostra o total.
export type CommentTab = "all" | "friends";
export type GameTab = CommentTab | "notes" | "synopsis";

type Props = {
  active: GameTab;
  friendCount: number | null;
  onChange: (tab: GameTab) => void;
  wide?: boolean;
  commentCount?: number | null;
};

export default function CommentTabs({ active, friendCount, onChange, wide = false, commentCount = null }: Props) {
  const { colors } = useAppTheme();
  // TEXTOS EDITÁVEIS
  const tabs: { key: GameTab; label: string }[] = [
    { key: "all", label: wide && commentCount !== null ? `Comentários (${commentCount})` : "Comentários" },
    { key: "friends", label: friendCount === null ? "Amigos" : `Amigos (${friendCount})` },
    ...(wide
      ? [
          { key: "notes" as const, label: "Notas" },
          { key: "synopsis" as const, label: "Sinopse" },
        ]
      : []),
  ];
  return (
    <View
      style={[styles.row, wide && styles.rowWide, { backgroundColor: colors.background, borderColor: colors.cardBorder }]}
      accessibilityRole="tablist"
    >
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => onChange(tab.key)}
            style={[styles.tab, wide && styles.tabWide]}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
          >
            <Text
              maxFontSizeMultiplier={1.3}
              style={[
                styles.label,
                { color: selected ? colors.textPrimary : colors.textSecondary, fontWeight: selected ? "800" : "500" },
              ]}
            >
              {tab.label}
            </Text>
            <View style={[styles.underline, wide && styles.underlineWide, { backgroundColor: selected ? colors.accent : "transparent" }]} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: "center", paddingTop: 12, minHeight: 46, justifyContent: "space-between" },
  label: { fontSize: 14, paddingVertical: 2 },
  underline: { height: 3, borderRadius: 2, alignSelf: "stretch", marginHorizontal: 24, marginTop: 8 },
  rowWide: { gap: 28 },
  tabWide: { flexGrow: 0, flexShrink: 0, flexBasis: "auto", alignItems: "flex-start" },
  underlineWide: { marginHorizontal: 0 },
});
