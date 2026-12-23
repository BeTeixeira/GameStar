import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";

type Props = {
  title: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  danger?: boolean;
  action?: { label: string; onPress: () => void }; // link à direita do título (ex.: "Trocar")
  children: React.ReactNode;
};

export default function SectionCard({ title, icon, danger, action, children }: Props) {
  const { colors } = useAppTheme();
  const titleColor = danger ? colors.danger : colors.textPrimary;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: danger ? colors.danger : colors.cardBorder },
      ]}
    >
      <View style={styles.header}>
        {icon && <Ionicons name={icon} size={15} color={titleColor} style={{ marginRight: 6 }} />}
        <Text style={[styles.title, { color: titleColor }]}>{title}</Text>
        {action && (
          <TouchableOpacity onPress={action.onPress} hitSlop={10} accessibilityRole="button" style={styles.action}>
            <Text style={{ color: colors.accent, fontSize: 12, fontWeight: "600" }}>{action.label}</Text>
          </TouchableOpacity>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 12 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  action: { marginLeft: "auto", paddingLeft: 12, paddingVertical: 2 },
  title: { fontSize: 13, fontWeight: "600" },
});