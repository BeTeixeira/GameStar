import React from "react";
import { Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";

// Botão de contorno do topo do perfil do site ("Ver como os outros me veem", "Editar perfil")
export default function ProfileHeroButton({
  label,
  icon,
  onPress,
  filled = false,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  filled?: boolean;
}) {
  const { colors } = useAppTheme();
  const color = filled ? colors.onAccent : colors.accent;
  return (
    <Pressable
      onPress={onPress}
      style={[styles.button, { borderColor: colors.accent, backgroundColor: filled ? colors.accent : "transparent" }]}
      accessibilityRole="button"
    >
      <Ionicons name={icon} size={15} color={color} />
      <Text style={[styles.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 36,
  },
  buttonText: { fontSize: 14, fontWeight: "600" },
});
