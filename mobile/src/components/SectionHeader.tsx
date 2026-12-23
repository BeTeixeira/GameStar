import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useAppTheme } from "../theme/ThemeContext";

// Título de uma seção com um link opcional à direita ("Ver tudo", "Editar"...).
type Props = { title: string; action?: string; onAction?: () => void };

export default function SectionHeader({ title, action, onAction }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      {action && onAction && (
        <TouchableOpacity onPress={onAction} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${action}: ${title}`}>
          <Text style={[styles.action, { color: colors.accent }]} maxFontSizeMultiplier={1.3}>
            {action}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 8 },
  title: { fontSize: 14, fontWeight: "700", flexShrink: 1, paddingVertical: 1 },
  action: { fontSize: 12, fontWeight: "600", paddingVertical: 2 },
});
