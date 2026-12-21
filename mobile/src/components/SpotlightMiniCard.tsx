import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { Game } from "../types";
import { WebPressState } from "../utils/useLayout";

type Props = {
  label: string; // TEXTO EDITÁVEL — etiqueta pequena em maiúsculas (ex.: "VOCÊ ESTÁ JOGANDO")
  game: Game;
  onPress: () => void;
};

// Cartão menor ao lado do destaque do catálogo (site): capinha, etiqueta e título.
export default function SpotlightMiniCard({ label, game, onPress }: Props) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ hovered }: WebPressState) => [
        styles.card,
        { backgroundColor: colors.card + "CC", borderColor: hovered ? colors.accent : colors.cardBorder },
      ]}
      accessibilityRole="link"
    >
      <View style={[styles.thumb, { backgroundColor: colors.inputBackground }]}>
        {game.image ? (
          <Image source={game.image} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <Ionicons name="image-outline" size={18} color={colors.textSecondary} />
        )}
      </View>
      <View style={styles.text}>
        <Text style={[styles.label, { color: colors.textSecondary }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
          {game.title}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // maxHeight: com só um ou dois cartões, eles não esticam até a altura do destaque
  card: { flex: 1, maxHeight: 80, flexDirection: "row", alignItems: "center", gap: 14, borderWidth: 1, borderRadius: 12, padding: 10 },
  thumb: { width: 46, height: 64, borderRadius: 6, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  text: { flex: 1, gap: 3 },
  label: { fontSize: 11, fontWeight: "700", letterSpacing: 0.6 },
  title: { fontSize: 15, fontWeight: "700" },
});
