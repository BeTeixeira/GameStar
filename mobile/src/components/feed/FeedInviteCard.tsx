import React, { useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { useAppTheme } from "../../theme/ThemeContext";
import { useIsWide } from "../../utils/useLayout";
import { api } from "../../services/api";
import { ApiFeedGameRating, ApiFeedInviteGame, starsToApiRating } from "../../types";
import StarRating from "../StarRating";
import FeedGameHeader from "./FeedGameHeader";
import FeedBackdrop from "./FeedBackdrop";
import CommentSheet from "../CommentSheet";

// Convite do Feed: pede a nota de um jogo que a pessoa ainda não avaliou.
// Tocar numa estrela já salva a nota (POST /reviews, sem texto); "Escrever comentário" abre a
// janela de comentário ali mesmo, sem sair do Feed.
type Props = {
  game: ApiFeedInviteGame;
  gameRating?: ApiFeedGameRating | null;
  height: number;
  playing?: boolean; // o jogo está em "Jogando" na lista da pessoa
  onOpenGame: () => void;
};

export default function FeedInviteCard({ game, gameRating, height, playing = false, onOpenGame }: Props) {
  const { colors } = useAppTheme();
  // Site em tela larga: capa do jogo bem maior (o cartão tem mais altura)
  const wide = useIsWide();
  const [stars, setStars] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [commenting, setCommenting] = useState(false);

  const rate = async (value: number) => {
    if (saving || saved) return;
    setStars(value);
    setSaving(true);
    setError(null);
    try {
      await api.post("/api/v1/reviews", { game_id: game.id, rating: starsToApiRating(value), body: null });
      setSaved(true);
    } catch (e: any) {
      // 409: a pessoa já avaliou este jogo em outro lugar — trata como salvo
      if (e?.status === 409) setSaved(true);
      else {
        setStars(0);
        setError(e?.message ?? "Não foi possível salvar a nota.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.page, { height }]}>
      <FeedBackdrop coverUrl={game.cover_image_url} />
      <FeedGameHeader
        title={game.title}
        coverUrl={game.cover_image_url}
        coverHeight={wide ? Math.min(380, height * 0.46) : Math.min(240, height * 0.32)}
        rating={game.review_count > 0 ? gameRating : null}
        onPress={onOpenGame}
      />

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.accent }]}>
        {/* TEXTOS EDITÁVEIS */}
        <Text style={[styles.lead, { color: colors.textPrimary }]}>
          {playing ? `Você está jogando ${game.title}.` : game.review_count === 0 ? "Ninguém comentou este jogo ainda." : "Você ainda não avaliou este jogo."}
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "center" }}>
          {saved ? "Nota salva! Que tal contar o que achou?" : playing ? "Quanto daria até agora?" : "Qual sua nota?"}
        </Text>

        <View style={styles.stars}>
          {saving ? <ActivityIndicator color={colors.accent} /> : <StarRating rating={stars} size={32} onRate={saved ? undefined : rate} />}
        </View>

        {saved && (
          <TouchableOpacity onPress={() => setCommenting(true)} style={[styles.button, { backgroundColor: colors.accent }]}>
            <Text style={[styles.buttonText, { color: colors.onAccent }]}>Escrever comentário</Text>
          </TouchableOpacity>
        )}
        {!!error && <Text style={{ color: colors.danger, fontSize: 12, textAlign: "center" }}>{error}</Text>}
      </View>

      <CommentSheet
        visible={commenting}
        gameId={game.id}
        gameTitle={game.title}
        initialStars={stars}
        onClose={() => setCommenting(false)}
        onSaved={(review) => setStars(Math.max(1, Math.round(review.rating / 2)))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // jogo e comentário juntos no meio da tela, com o comentário em destaque
  page: { paddingHorizontal: 16, paddingVertical: 14, justifyContent: "center", gap: 20 },
  card: { borderWidth: 1, borderRadius: 14, padding: 18, gap: 10, alignItems: "stretch" },
  lead: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  stars: { alignItems: "center", minHeight: 40, justifyContent: "center" },
  button: { borderRadius: 8, paddingVertical: 11, alignItems: "center" },
  buttonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
