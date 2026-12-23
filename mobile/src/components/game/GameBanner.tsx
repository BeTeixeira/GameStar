import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";

// Topo da página do jogo: a capa desfocada de fundo e, no centro, a capa pequena
// e o nome do jogo. Botão voltar em círculo no canto.
type Props = { title: string; meta?: string; coverUrl: string | null; onBack: () => void };

const COVER_HEIGHT = 96;

export default function GameBanner({ title, meta, coverUrl, onBack }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.banner, { backgroundColor: colors.card }]}>
      {coverUrl && (
        <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={6} />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(11,7,24,0.4)" }]} />

      <TouchableOpacity
        onPress={onBack}
        style={styles.back}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
      >
        <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
      </TouchableOpacity>

      <View style={[styles.cover, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        {coverUrl ? (
          <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        ) : (
          <Ionicons name="image-outline" size={26} color={colors.textSecondary} />
        )}
      </View>
      <Text style={styles.title} numberOfLines={2} accessibilityRole="header">
        {title}
      </Text>
      {/* gênero · desenvolvedora · ano */}
      {!!meta && (
        <Text style={styles.meta} numberOfLines={1}>
          {meta}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { overflow: "hidden", alignItems: "center", paddingTop: 14, paddingBottom: 12, gap: 8 },
  back: {
    position: "absolute",
    top: 8,
    left: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.45)",
    zIndex: 1,
  },
  cover: {
    height: COVER_HEIGHT,
    width: (COVER_HEIGHT * 2) / 3,
    borderRadius: 8,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  meta: { color: "#FFFFFF", opacity: 0.85, fontSize: 12, paddingHorizontal: 24, marginTop: -4 },
  title: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
    textAlign: "center",
    paddingHorizontal: 56,
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowRadius: 6,
  },
});
