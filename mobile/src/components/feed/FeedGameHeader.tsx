import React from "react";
import { Text, TouchableOpacity, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { ApiFeedGameRating } from "../../types";

// Capa (2:3), nome e nota do jogo no topo de cada tela do Feed. Tocar abre a página do jogo.
// A nota é a mesma da página do jogo: usuários e especialistas separados (API em 1–10, aqui em estrelas).
type Props = {
  title: string;
  coverUrl: string | null;
  coverHeight: number;
  rating?: ApiFeedGameRating | null;
  onPress: () => void;
};

const toStars = (average: number) => (average / 2).toFixed(1).replace(".", ",");

export default function FeedGameHeader({ title, coverUrl, coverHeight, rating, onPress }: Props) {
  const { colors } = useAppTheme();
  const hasUsers = !!rating?.user_count && rating.user_average != null;
  const hasExperts = !!rating?.expert_count && rating.expert_average != null;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={styles.wrapper} accessibilityLabel={`Abrir ${title}`}>
      <View
        style={[
          styles.cover,
          { height: coverHeight, width: (coverHeight * 2) / 3, backgroundColor: colors.card, borderColor: colors.cardBorder },
        ]}
      >
        {coverUrl ? (
          <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        ) : (
          <Ionicons name="image-outline" size={28} color={colors.textSecondary} />
        )}
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
        {title}
      </Text>

      {rating && (
        <View style={styles.ratings}>
          {/* TEXTOS EDITÁVEIS */}
          {hasUsers ? (
            <View style={styles.rating}>
              <Ionicons name="star" size={13} color="#FFC83D" />
              <Text style={[styles.ratingValue, { color: colors.textPrimary }]}>{toStars(rating.user_average!)}</Text>
              <Text style={[styles.ratingLabel, { color: colors.textSecondary }]}>
                · {rating.user_count} {rating.user_count === 1 ? "nota" : "notas"}
              </Text>
            </View>
          ) : (
            <Text style={[styles.ratingLabel, { color: colors.textSecondary }]}>Sem notas de usuários</Text>
          )}
          {hasExperts && (
            <View style={styles.rating}>
              <Ionicons name="ribbon" size={13} color={colors.accent} />
              <Text style={[styles.ratingValue, { color: colors.textPrimary }]}>{toStars(rating.expert_average!)}</Text>
              <Text style={[styles.ratingLabel, { color: colors.textSecondary }]}>especialistas</Text>
            </View>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: "center", gap: 6 },
  cover: { borderRadius: 10, borderWidth: 1, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  title: { fontSize: 15, fontWeight: "700", textAlign: "center", paddingHorizontal: 24 },
  ratings: { flexDirection: "row", alignItems: "center", gap: 14, flexWrap: "wrap", justifyContent: "center" },
  rating: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingValue: { fontSize: 13, fontWeight: "700" },
  ratingLabel: { fontSize: 12 },
});
