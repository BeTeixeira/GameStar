import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { ThemeOverride, useAppTheme } from "../theme/ThemeContext";

type Props = { themeId: string; height?: number };

// Miniatura de uma tela do app com o tema: fundo, barra, card, estrelas e botão.
export default function ThemePreview({ themeId, height = 112 }: Props) {
  return (
    <ThemeOverride themeId={themeId}>
      <Mock height={height} />
    </ThemeOverride>
  );
}

function Mock({ height }: { height: number }) {
  const { colors, theme } = useAppTheme();
  const b = theme.button;
  const unit = height / 112; // tudo escala com a altura
  const radius = Math.min(b.radius, 10) * unit;
  const buttonStyle = [
    styles.button,
    { height: 16 * unit, borderRadius: radius },
    b.borderWidth && b.borderColor ? { borderWidth: Math.max(1, b.borderWidth / 2), borderColor: b.borderColor } : null,
  ];
  return (
    <View style={[styles.screen, { height, backgroundColor: colors.background, borderColor: colors.cardBorder }]}>
      <View style={[styles.bar, { height: 14 * unit, backgroundColor: colors.headerBackground }]} />
      <View style={[styles.card, { padding: 8 * unit, backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={[styles.line, { height: 6 * unit, width: "70%", backgroundColor: colors.textPrimary }]} />
        <View style={[styles.line, { height: 5 * unit, width: "45%", backgroundColor: colors.textSecondary }]} />
        <View style={styles.stars}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Ionicons key={i} name="star" size={9 * unit} color={colors.star} />
          ))}
        </View>
      </View>
      {Array.isArray(b.fill) ? (
        <LinearGradient colors={b.fill as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={buttonStyle} />
      ) : (
        <View style={[buttonStyle, { backgroundColor: b.fill === "transparent" ? "transparent" : b.fill }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { borderRadius: 14, borderWidth: 1, overflow: "hidden", padding: 8, gap: 6 },
  bar: { marginHorizontal: -8, marginTop: -8, marginBottom: 2 },
  card: { borderRadius: 8, borderWidth: 1, gap: 4 },
  line: { borderRadius: 3 },
  stars: { flexDirection: "row", gap: 2, marginTop: 2 },
  button: { marginTop: "auto", marginHorizontal: 12 },
});
