import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Game } from "../types";
import { useAppTheme } from "../theme/ThemeContext";
import StarRating from "./StarRating";
import Tag from "./Tag";

// Card do modo grade do catálogo: capa vertical (2:3, formato da Steam) com o
// nome logo abaixo. Dois por linha; a largura vem da coluna da FlatList.
type Props = {
  game: Game;
  rating?: number;
  badge?: string;
  onPress: () => void;
};

export default function GameGridCard({ game, rating, badge, onPress }: Props) {
  const { colors } = useAppTheme();

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={styles.card}>
      <View style={[styles.cover, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        {game.image ? (
          <Image source={game.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        ) : (
          <Ionicons name="image-outline" size={26} color={colors.textSecondary} />
        )}
        {badge && (
          <View style={styles.badge}>
            <Tag label={badge} tone="ok" />
          </View>
        )}
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
        {game.title}
      </Text>
      {rating != null && <StarRating rating={rating} />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, marginBottom: 14 },
  cover: {
    width: "100%",
    aspectRatio: 2 / 3,
    borderRadius: 10,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: { position: "absolute", top: 6, right: 6 },
  title: { fontSize: 12, fontWeight: "600", marginTop: 6 },
});
