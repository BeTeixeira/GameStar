import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { useIsWide } from "../../utils/useLayout";
import { ApiFeedGameRating, ApiReview, EXPERT_AREA_LABELS, mapApiReview } from "../../types";
import Avatar from "../Avatar";
import StarRating from "../StarRating";
import FeedGameHeader from "./FeedGameHeader";
import FeedBackdrop from "./FeedBackdrop";
import ReviewModal from "../ReviewModal";

// Uma tela do Feed: jogo em cima, comentário em destaque embaixo.
// Texto longo fica cortado; "ver mais" abre o comentário inteiro numa janela.
const BODY_LINES = 7;
// Cartão mais baixo (tela pequena, ou o primeiro, que divide a altura com os amigos): capa e texto menores
const COMPACT_HEIGHT = 520;
const COMPACT_BODY_LINES = 3;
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
  // Só no celular: etiqueta "Amigo", "Útil" e "+ Jogar depois" (o site segue como estava)
  social?: {
    isFriend: boolean;
    onToggleLike: () => void;
    listed: "later" | "other" | null; // já está na lista da pessoa? ("other" = outro status)
    onToggleLater?: () => void; // conta especialista não tem lista
  };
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
  social,
}: Props) {
  const { colors } = useAppTheme();
  // Site em tela larga: capa do jogo bem maior (o cartão tem mais altura)
  const wide = useIsWide();
  const [expanded, setExpanded] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const r = mapApiReview(review);
  const hidden = r.isSpoiler && !revealed;
  const compact = !wide && height < COMPACT_HEIGHT;
  const bodyLines = compact ? COMPACT_BODY_LINES : BODY_LINES;
  const coverHeight = wide ? Math.min(380, height * 0.46) : Math.min(240, height * (compact ? 0.24 : 0.32));
  const more = !hidden && (truncated || r.body.length > (compact ? LONG_BODY_CHARS / 2 : LONG_BODY_CHARS));

  return (
    <View style={[styles.page, { height }, compact && styles.compactPage]}>
      <FeedBackdrop coverUrl={r.gameCover} />
      <FeedGameHeader
        title={r.gameTitle ?? "Jogo"}
        coverUrl={r.gameCover}
        coverHeight={coverHeight}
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
              {social?.isFriend && (
                <View style={[styles.tag, styles.friendTag, { borderColor: colors.accent }]}>
                  <Ionicons name="people-outline" size={10} color={colors.accent} />
                  {/* TEXTO EDITÁVEL */}
                  <Text style={[styles.tagText, { color: colors.accent }]} maxFontSizeMultiplier={1.3}>
                    Amigo
                  </Text>
                </View>
              )}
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
            numberOfLines={bodyLines}
            // Android só informa as linhas visíveis: chegar ao limite já indica texto cortado
            onTextLayout={(e) => setTruncated(e.nativeEvent.lines.length >= bodyLines)}
          >
            {r.body}
          </Text>
        )}

        <View style={styles.footer}>
          {more ? (
            <TouchableOpacity onPress={() => setExpanded(true)} hitSlop={8}>
              {/* TEXTO EDITÁVEL */}
              <Text style={{ color: colors.accent, fontSize: 12, fontWeight: "700" }}>ver mais</Text>
            </TouchableOpacity>
          ) : (
            <View />
          )}
          <View style={styles.actions}>
            {canComment && !social && (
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

        {/* AÇÕES do celular: Útil, Comentar e Jogar depois. TEXTOS EDITÁVEIS */}
        {social && (
          <View style={[styles.socialRow, { borderColor: colors.cardBorder }]}>
            <SocialAction
              icon={r.likedByMe ? "thumbs-up" : "thumbs-up-outline"}
              label={r.likeCount > 0 ? `Útil ${r.likeCount}` : "Útil"}
              active={r.likedByMe}
              accessibilityLabel={r.likedByMe ? "Tirar o útil" : "Marcar como útil"}
              onPress={social.onToggleLike}
            />
            {canComment && (
              <SocialAction
                icon="chatbubble-outline"
                label="Comentar"
                accessibilityLabel={`Comentar ${r.gameTitle ?? "este jogo"}`}
                onPress={onComment}
              />
            )}
            {social.onToggleLater && (
              <SocialAction
                icon={social.listed ? "checkmark" : "add"}
                label={social.listed === "other" ? "Na lista" : "Jogar depois"}
                active={social.listed !== null}
                disabled={social.listed === "other"}
                accessibilityLabel={social.listed ? "Está na sua lista" : "Colocar em jogar depois"}
                onPress={social.onToggleLater}
              />
            )}
          </View>
        )}
      </View>

      <ReviewModal
        visible={expanded}
        review={r}
        heading={`${r.author} · ${r.gameTitle}`}
        onClose={() => setExpanded(false)}
      />
    </View>
  );
}

type SocialActionProps = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  accessibilityLabel: string;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

function SocialAction({ icon, label, accessibilityLabel, active = false, disabled = false, onPress }: SocialActionProps) {
  const { colors } = useAppTheme();
  const color = active ? colors.accent : colors.textSecondary;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={styles.socialAction}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active, disabled }}
    >
      <Ionicons name={icon} size={16} color={color} />
      <Text style={[styles.socialText, { color }]} maxFontSizeMultiplier={1.2} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // jogo e comentário juntos no meio da tela, com o comentário em destaque
  page: { paddingHorizontal: 16, paddingVertical: 14, justifyContent: "center", gap: 20 },
  compactPage: { paddingVertical: 8, gap: 10 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  author: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  authorName: { fontSize: 14, fontWeight: "700" },
  tag: { flexDirection: "row", alignItems: "center", gap: 3, alignSelf: "flex-start", borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, marginTop: 2 },
  friendTag: { borderWidth: 1 },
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
  socialRow: { flexDirection: "row", justifyContent: "space-between", gap: 8, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10 },
  socialAction: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 28 },
  socialText: { fontSize: 12, fontWeight: "700", paddingVertical: 1 },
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
