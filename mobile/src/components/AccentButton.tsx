import React from "react";
import { ActivityIndicator, StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAppTheme } from "../theme/ThemeContext";

type Props = {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  busy?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

// Ângulo do CSS (135deg...) → pontos de início e fim do degradê
function gradientPoints(angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  const x = Math.cos(rad) / 2;
  const y = Math.sin(rad) / 2;
  return { start: { x: 0.5 - x, y: 0.5 - y }, end: { x: 0.5 + x, y: 0.5 + y } };
}

// BOTÃO PRINCIPAL NO ESTILO DO TEMA: degradê, contorno, cantos e brilho de cada tema
// (src/data/temas.ts → button). Ex.: Neon é vazado com contorno; Arcade é quadrado.
export default function AccentButton({ label, onPress, icon, busy, disabled, style }: Props) {
  const { theme, colors } = useAppTheme();
  const b = theme.button;
  const textColor = b.text;
  const radius = Math.min(b.radius, 24);
  const glow = b.glow
    ? { shadowColor: b.glow, shadowOpacity: 1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 }
    : null;
  const border = b.borderWidth && b.borderColor ? { borderWidth: b.borderWidth, borderColor: b.borderColor } : null;

  const inner = (
    <View style={styles.row}>
      {busy ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={16} color={textColor} />}
          <Text maxFontSizeMultiplier={1.3} style={[styles.label, { color: textColor }]}>
            {label}
          </Text>
        </>
      )}
    </View>
  );

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || busy}
      activeOpacity={0.85}
      style={[{ borderRadius: radius, opacity: disabled ? 0.5 : 1 }, glow, style]}
    >
      {Array.isArray(b.fill) ? (
        <LinearGradient
          colors={b.fill as [string, string, ...string[]]}
          {...gradientPoints(b.angle)}
          style={[styles.body, { borderRadius: radius }, border]}
        >
          {inner}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.body,
            { borderRadius: radius, backgroundColor: b.fill === "transparent" ? colors.background : b.fill },
            border,
          ]}
        >
          {inner}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  body: { paddingVertical: 12, paddingHorizontal: 18, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  label: { fontSize: 14, fontWeight: "700", paddingVertical: 1 },
});
