import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useAppTheme } from "../../theme/ThemeContext";

// Abas "Comentários | Amigos (N)" da página do jogo. A aba ativa tem sublinhado e
// texto em negrito (não só a cor).
export type CommentTab = "all" | "friends";

type Props = { active: CommentTab; friendCount: number | null; onChange: (tab: CommentTab) => void };

export default function CommentTabs({ active, friendCount, onChange }: Props) {
  const { colors } = useAppTheme();
  // TEXTOS EDITÁVEIS
  const tabs: { key: CommentTab; label: string }[] = [
    { key: "all", label: "Comentários" },
    { key: "friends", label: friendCount === null ? "Amigos" : `Amigos (${friendCount})` },
  ];
  return (
    <View style={[styles.row, { backgroundColor: colors.background, borderColor: colors.cardBorder }]} accessibilityRole="tablist">
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => onChange(tab.key)}
            style={styles.tab}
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
            <View style={[styles.underline, { backgroundColor: selected ? colors.accent : "transparent" }]} />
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
});
