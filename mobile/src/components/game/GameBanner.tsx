import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";

// Faixa do topo da página do jogo: capa em faixa, escurecida em degradê para o título
// ficar legível, botão voltar em círculo e o nome do jogo no canto de baixo.
type Props = { title: string; coverUrl: string | null; onBack: () => void };

const HEIGHT = 96;

export default function GameBanner({ title, coverUrl, onBack }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.banner, { backgroundColor: colors.card }]}>
      {coverUrl && <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />}
      {/* degradê: três faixas que escurecem de cima para baixo */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(11,7,24,0.25)" }]} />
      <View style={[styles.fade, { height: HEIGHT * 0.66, backgroundColor: "rgba(11,7,24,0.35)" }]} />
      <View style={[styles.fade, { height: HEIGHT * 0.38, backgroundColor: "rgba(11,7,24,0.45)" }]} />

      <TouchableOpacity
        onPress={onBack}
        style={styles.back}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
      >
        <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
      </TouchableOpacity>
      <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { height: HEIGHT, overflow: "hidden", justifyContent: "flex-end" },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0 },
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
  },
  title: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    paddingHorizontal: 16,
    paddingBottom: 8,
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowRadius: 6,
  },
});
