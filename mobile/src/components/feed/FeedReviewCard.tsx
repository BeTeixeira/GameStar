import React, { useState } from "react";
import { View, Text, TouchableOpacity, Modal, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { useIsWide } from "../../utils/useLayout";
import { ApiFeedGameRating, ApiReview, EXPERT_AREA_LABELS, mapApiReview } from "../../types";
import Avatar from "../Avatar";
import StarRating from "../StarRating";
import FeedGameHeader from "./FeedGameHeader";
import FeedBackdrop from "./FeedBackdrop";

// Uma tela do Feed: jogo em cima, comentário em destaque embaixo.
// Texto longo fica cortado; "ver mais" abre o comentário inteiro numa janela.
const BODY_LINES = 7;
// Reserva: na versão web não há medição de linhas; texto longo assim sempre passa de 7 linhas
const LONG_BODY_CHARS = 280;

type Props = {
  review: ApiReview;
  gameRating?: ApiFeedGameRating | null;
  height: number;
  reported: boolean;
  canComment: boolean;
  onComment: () => void;
  onOpenGame: () => void;
  onOpenProfile: () => void;
  onReport: () => void;
};

export default function FeedReviewCard({
  review,
  gameRating,
  height,
  reported,
  canComment,
  onComment,
  onOpenGame,
  onOpenProfile,
  onReport,
}: Props) {
  const { colors } = useAppTheme();
  // Site em tela larga: capa do jogo bem maior (o cartão tem mais altura)
  const wide = useIsWide();
  const [expanded, setExpanded] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const r = mapApiReview(review);
  const hidden = r.isSpoiler && !revealed;

  return (
    <View style={[styles.page, { height }]}>
      <FeedBackdrop coverUrl={r.gameCover} />
      <FeedGameHeader
        title={r.gameTitle ?? "Jogo"}
        coverUrl={r.gameCover}
        coverHeight={wide ? Math.min(380, height * 0.46) : Math.min(240, height * 0.32)}
        rating={gameRating}
        onPress={onOpenGame}
      />

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={styles.authorRow}>
          <TouchableOpacity onPress={onOpenProfile} style={styles.author} hitSlop={6} accessibilityLabel={`Perfil de ${r.author}`}>
            <Avatar avatarUrl={review.avatar_url ?? null} crop={review.avatar_crop} name={r.author} size={38} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.authorName, { color: colors.textPrimary }]} numberOfLines={1}>
                {r.author}
              </Text>
              {r.isExpert && (
                <View style={[styles.tag, { backgroundColor: colors.accent }]}>
                  <Ionicons name="ribbon-outline" size={10} color={colors.onAccent} />
                  {/* TEXTO EDITÁVEL */}
                  <Text style={[styles.tagText, { color: colors.onAccent }]} maxFontSizeMultiplier={1.3}>
                    Especialista{r.expertiseArea ? ` · ${EXPERT_AREA_LABELS[r.expertiseArea]}` : ""}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
          <StarRating rating={r.rating} size={14} />
        </View>

        {!!r.title && <Text style={[styles.reviewTitle, { color: colors.textPrimary }]}>{r.title}</Text>}

        {hidden ? (
          // Spoiler: o texto só aparece quando a pessoa toca
          <TouchableOpacity
            onPress={() => setRevealed(true)}
            style={[styles.spoiler, { backgroundColor: colors.inputBackground, borderColor: colors.cardBorder }]}
            accessibilityRole="button"
            accessibilityLabel="Comentário com spoiler. Toque para mostrar o texto."
          >
            <Ionicons name="eye-off-outline" size={18} color={colors.textSecondary} />
            {/* TEXTO EDITÁVEL */}
            <Text style={{ color: colors.textSecondary, fontSize: 14, fontWeight: "600" }}>Spoiler · Toque para ver</Text>
          </TouchableOpacity>
        ) : (
          <Text
            style={[styles.body, { color: colors.textPrimary }]}
            numberOfLines={BODY_LINES}
            // Android só informa as linhas visíveis: chegar ao limite já indica texto cortado
            onTextLayout={(e) => setTruncated(e.nativeEvent.lines.length >= BODY_LINES)}
          >
            {r.body}
          </Text>
        )}

        <View style={styles.footer}>
          {!hidden && (truncated || r.body.length > LONG_BODY_CHARS) ? (
            <TouchableOpacity onPress={() => setExpanded(true)} hitSlop={8}>
              {/* TEXTO EDITÁVEL */}
              <Text style={{ color: colors.accent, fontSize: 12, fontWeight: "700" }}>ver mais</Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}
          <View style={styles.actions}>
            {canComment && (
              <TouchableOpacity
                onPress={onComment}
                style={[styles.commentButton, { borderColor: colors.accent }]}
                hitSlop={6}
                accessibilityLabel={`Comentar ${r.gameTitle ?? "este jogo"}`}
              >
                <Ionicons name="chatbubble-outline" size={14} color={colors.accent} />
                {/* TEXTO EDITÁVEL */}
                <Text style={{ color: colors.accent, fontSize: 12, fontWeight: "700" }} maxFontSizeMultiplier={1.3}>
                  Comentar
                </Text>
              </TouchableOpacity>
            )}
            {reported ? (
              // TEXTO EDITÁVEL
              <Text style={{ color: colors.textSecondary, fontSize: 11 }}>Denúncia enviada</Text>
            ) : (
              <TouchableOpacity onPress={onReport} hitSlop={10} accessibilityLabel="Denunciar comentário">
                <Ionicons name="flag-outline" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      <Modal visible={expanded} transparent animationType="fade" onRequestClose={() => setExpanded(false)}>
        <View style={styles.overlay}>
          <View style={[styles.full, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={styles.fullHeader}>
              <Text style={[styles.authorName, { color: colors.textPrimary, flex: 1 }]} numberOfLines={1}>
                {r.author} · {r.gameTitle}
              </Text>
              <TouchableOpacity onPress={() => setExpanded(false)} hitSlop={10} accessibilityLabel="Fechar">
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {!!r.title && <Text style={[styles.reviewTitle, { color: colors.textPrimary }]}>{r.title}</Text>}
              <Text style={[styles.body, { color: colors.textPrimary }]}>{r.body}</Text>
              {!!r.pros && <Text style={[styles.extra, { color: colors.textSecondary }]}>+ {r.pros}</Text>}
              {!!r.cons && <Text style={[styles.extra, { color: colors.textSecondary }]}>− {r.cons}</Text>}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  // jogo e comentário juntos no meio da tela, com o comentário em destaque
  page: { paddingHorizontal: 16, paddingVertical: 14, justifyContent: "center", gap: 20 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  author: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  authorName: { fontSize: 14, fontWeight: "700" },
  tag: { flexDirection: "row", alignItems: "center", gap: 3, alignSelf: "flex-start", borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, marginTop: 2 },
  tagText: { color: "#FFFFFF", fontSize: 9, fontWeight: "700", paddingVertical: 1 },
  reviewTitle: { fontSize: 14, fontWeight: "700" },
  body: { fontSize: 15, lineHeight: 22 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  actions: { flexDirection: "row", alignItems: "center", gap: 14 },
  commentButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", padding: 16 },
  full: { borderWidth: 1, borderRadius: 14, padding: 16, maxHeight: "80%", gap: 10 },
  fullHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  extra: { fontSize: 13, marginTop: 8 },
  spoiler: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 10,
    minHeight: 64,
  },
});
