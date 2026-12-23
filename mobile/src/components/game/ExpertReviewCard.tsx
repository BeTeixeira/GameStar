import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { EXPERT_AREA_LABELS, Review } from "../../types";
import Avatar from "../Avatar";
import ReviewModal from "../ReviewModal";
import StarRating from "../StarRating";

// Página do jogo no celular: a análise de um especialista em destaque, com "Ler análise".
// Com spoiler, o trecho não aparece aqui: só depois de tocar.
type Props = { review: Review; onOpenProfile: () => void };

export default function ExpertReviewCard({ review, onOpenProfile }: Props) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.accent }]}>
      <View style={styles.top}>
        <TouchableOpacity onPress={onOpenProfile} style={styles.author} hitSlop={6} accessibilityLabel={`Perfil de ${review.author}`}>
          <Avatar avatarUrl={review.avatarUrl} crop={review.avatarCrop} name={review.author} size={34} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
              {review.author}
            </Text>
            <View style={styles.tag}>
              <Ionicons name="ribbon-outline" size={11} color={colors.accent} />
              {/* TEXTOS EDITÁVEIS */}
              <Text style={{ color: colors.accent, fontSize: 11, fontWeight: "700", flexShrink: 1 }} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                Especialista{review.expertiseArea ? ` · ${EXPERT_AREA_LABELS[review.expertiseArea]}` : ""}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
        <StarRating rating={review.rating} size={13} />
      </View>
      <Text style={[styles.excerpt, { color: colors.textSecondary }]} numberOfLines={2}>
        {review.isSpoiler ? "Esta análise contém spoiler." : review.title || review.body}
      </Text>
      <TouchableOpacity onPress={() => setOpen(true)} hitSlop={8} accessibilityRole="button" style={styles.read}>
        <Text style={{ color: colors.accent, fontSize: 13, fontWeight: "700" }}>Ler análise</Text>
      </TouchableOpacity>
      <ReviewModal visible={open} review={review} heading={review.author} onClose={() => setOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8, marginHorizontal: 16, marginBottom: 10 },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  author: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontSize: 13, fontWeight: "700" },
  tag: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 1 },
  excerpt: { fontSize: 13, lineHeight: 18 },
  read: { alignSelf: "flex-start", paddingVertical: 2 },
});
