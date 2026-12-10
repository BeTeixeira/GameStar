import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { EXPERT_AREA_LABELS, Review } from "../../types";
import { formatDate } from "../../utils/confirm";
import Avatar from "../Avatar";
import StarRating from "../StarRating";

// ============================================================
// CARD DE COMENTÁRIO da página do jogo (abas Comentários e Amigos).
// - Texto em até 4 linhas, com "Ver mais".
// - Spoiler: o texto fica escondido até a pessoa tocar ("Toque para ver");
//   nota, autor e data continuam visíveis. revealByDefault já mostra o texto
//   (para uma futura opção "Sempre mostrar spoilers" no Perfil).
// - Curtir ("útil") e o menu "⋯" (denunciar, editar, excluir) ficam no rodapé.
// ============================================================

const BODY_LINES = 4;
// Reserva para a web, que não mede linhas: texto maior que isso sempre passa de 4 linhas
const LONG_BODY_CHARS = 220;

type Props = {
  review: Review;
  isMine: boolean;
  isFriend?: boolean;
  following?: boolean;
  showFollow?: boolean;
  canLike: boolean;
  hasMenu: boolean;
  revealByDefault?: boolean;
  onOpenProfile: () => void;
  onToggleFollow?: () => void;
  onToggleLike: () => void;
  onMenu: () => void;
  onShare?: () => void; // só nas avaliações da própria pessoa: abre o cartão de compartilhar
};

export default function CommentCard({
  review,
  isMine,
  isFriend,
  following,
  showFollow,
  canLike,
  hasMenu,
  revealByDefault = false,
  onOpenProfile,
  onToggleFollow,
  onToggleLike,
  onMenu,
  onShare,
}: Props) {
  const { colors } = useAppTheme();
  const [revealed, setRevealed] = useState(revealByDefault);
  const [expanded, setExpanded] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const hidden = review.isSpoiler && !revealed;
  const long = truncated || review.body.length > LONG_BODY_CHARS;
  const highlight = isFriend ? colors.accent : review.isExpert ? colors.accent : colors.cardBorder;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: isFriend ? colors.pillInactive : colors.card, borderColor: highlight },
        isFriend && styles.friendCard,
      ]}
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onOpenProfile}
          style={styles.author}
          hitSlop={6}
          accessibilityRole="link"
          accessibilityLabel={`Perfil de ${review.author}`}
        >
          <Avatar avatarUrl={review.avatarUrl} crop={review.avatarCrop} name={review.author} size={34} />
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                {review.author}
              </Text>
              {/* TEXTOS EDITÁVEIS — etiquetas ao lado do nome */}
              {isFriend && <Label text="Amigo" color={colors.accent} />}
              {review.isSpoiler && <Label text="Spoiler" color={colors.danger} />}
            </View>
            <Text style={{ fontSize: 11, color: colors.textSecondary }} maxFontSizeMultiplier={1.3}>
              {formatDate(review.date)}
            </Text>
          </View>
        </TouchableOpacity>
        <StarRating rating={review.rating} size={13} />
      </View>

      {review.isExpert && (
        <View style={styles.expertRow}>
          <Ionicons name="ribbon-outline" size={12} color={colors.accent} />
          <Text style={{ fontSize: 11, fontWeight: "700", color: colors.accent }} maxFontSizeMultiplier={1.3}>
            Especialista{review.expertiseArea ? ` · ${EXPERT_AREA_LABELS[review.expertiseArea]}` : ""}
          </Text>
          {showFollow && onToggleFollow && (
            <TouchableOpacity
              onPress={onToggleFollow}
              hitSlop={8}
              style={[
                styles.follow,
                { borderColor: colors.accent, backgroundColor: following ? colors.accent : "transparent" },
              ]}
            >
              <Text
                style={{ fontSize: 11, fontWeight: "600", color: following ? colors.onAccent : colors.accent }}
                maxFontSizeMultiplier={1.3}
              >
                {following ? "Seguindo" : "Seguir"}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {hidden ? (
        <TouchableOpacity
          onPress={() => setRevealed(true)}
          style={[styles.spoiler, { backgroundColor: colors.inputBackground, borderColor: colors.cardBorder }]}
          accessibilityRole="button"
          accessibilityLabel="Comentário com spoiler. Toque para mostrar o texto."
        >
          <Ionicons name="eye-off-outline" size={18} color={colors.textSecondary} />
          {/* TEXTO EDITÁVEL */}
          <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: "600" }}>Toque para ver</Text>
        </TouchableOpacity>
      ) : (
        <View style={{ gap: 4 }}>
          {review.isExpert && !!review.title && (
            <Text style={[styles.title, { color: colors.textPrimary }]}>{review.title}</Text>
          )}
          <Text
            style={[styles.body, { color: colors.textPrimary }]}
            numberOfLines={expanded ? undefined : BODY_LINES}
            // Android só informa as linhas visíveis: chegar ao limite indica texto cortado
            onTextLayout={(e) => !expanded && setTruncated(e.nativeEvent.lines.length >= BODY_LINES)}
          >
            {review.body}
          </Text>
          {review.isExpert && !!review.pros && (
            <Text style={[styles.extra, { color: colors.textSecondary }]}>
              <Text style={{ fontWeight: "700", color: colors.success }}>Prós: </Text>
              {review.pros}
            </Text>
          )}
          {review.isExpert && !!review.cons && (
            <Text style={[styles.extra, { color: colors.textSecondary }]}>
              <Text style={{ fontWeight: "700", color: colors.danger }}>Contras: </Text>
              {review.cons}
            </Text>
          )}
          <View style={styles.links}>
            {long && (
              <TouchableOpacity onPress={() => setExpanded((v) => !v)} hitSlop={10}>
                {/* TEXTOS EDITÁVEIS */}
                <Text style={[styles.link, { color: colors.accent }]}>{expanded ? "Ver menos" : "Ver mais"}</Text>
              </TouchableOpacity>
            )}
            {review.isSpoiler && (
              <TouchableOpacity onPress={() => setRevealed(false)} hitSlop={10}>
                <Text style={[styles.link, { color: colors.textSecondary }]}>Ocultar</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          onPress={onToggleLike}
          disabled={!canLike}
          hitSlop={12}
          style={styles.like}
          accessibilityRole="button"
          accessibilityState={{ selected: review.likedByMe, disabled: !canLike }}
          accessibilityLabel={`${review.likedByMe ? "Desmarcar útil" : "Marcar como útil"}. ${review.likeCount} ${
            review.likeCount === 1 ? "pessoa achou útil" : "pessoas acharam útil"
          }`}
        >
          <Ionicons
            name={review.likedByMe ? "thumbs-up" : "thumbs-up-outline"}
            size={17}
            color={review.likedByMe ? colors.accent : colors.textSecondary}
          />
          <Text
            style={{ fontSize: 12, fontWeight: "600", color: review.likedByMe ? colors.accent : colors.textSecondary }}
            maxFontSizeMultiplier={1.3}
          >
            {review.likeCount > 0 ? review.likeCount : isMine ? "" : "Útil"}
          </Text>
        </TouchableOpacity>
        {onShare && (
          <TouchableOpacity onPress={onShare} hitSlop={12} accessibilityLabel="Compartilhar sua avaliação">
            <Ionicons name="share-social-outline" size={18} color={colors.accent} />
          </TouchableOpacity>
        )}
        {hasMenu && (
          <TouchableOpacity onPress={onMenu} hitSlop={12} style={styles.menu} accessibilityLabel="Mais opções do comentário">
            <Ionicons name="ellipsis-horizontal" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

function Label({ text, color }: { text: string; color: string }) {
  return (
    <View style={[styles.label, { borderColor: color }]}>
      <Text style={[styles.labelText, { color }]} maxFontSizeMultiplier={1.3}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8, marginHorizontal: 16, marginBottom: 10 },
  friendCard: { borderLeftWidth: 3 },
  header: { flexDirection: "row", alignItems: "center", gap: 8 },
  author: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  name: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  label: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1 },
  labelText: { fontSize: 10, fontWeight: "700", paddingVertical: 1 },
  expertRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  follow: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  spoiler: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 10,
    minHeight: 48,
  },
  title: { fontSize: 14, fontWeight: "700" },
  body: { fontSize: 14, lineHeight: 20 },
  extra: { fontSize: 13 },
  links: { flexDirection: "row", gap: 16 },
  link: { fontSize: 13, fontWeight: "700" },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  like: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32, paddingRight: 8 },
  menu: { minWidth: 32, minHeight: 32, alignItems: "center", justifyContent: "center" },
});
