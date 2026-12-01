import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { useLibrary } from "../../context/LibraryContext";
import { api } from "../../services/api";
import { ApiReview, MIN_COMMENT_LENGTH, starsToApiRating } from "../../types";
import { actionErrorMessage } from "../../utils/errors";
import StarRating from "../StarRating";

// Janela do Feed para dar nota e comentar o jogo da tela, sem sair do Feed.
// É a mesma avaliação da página do jogo (1 por pessoa por jogo): se já existe, abre para editar.
// API: GET /reviews/game/{id} (acha a sua), POST /reviews (nova) ou PATCH /reviews/{id} (editar).
type Props = {
  visible: boolean;
  gameId: string;
  gameTitle: string;
  initialStars?: number;
  onClose: () => void;
  onSaved?: (stars: number) => void;
};

export default function FeedCommentSheet({ visible, gameId, gameTitle, initialStars = 0, onClose, onSaved }: Props) {
  const { colors } = useAppTheme();
  const { user, refreshMe } = useAuth();
  const { refreshMyReviews } = useLibrary();
  const [loading, setLoading] = useState(false);
  const [myReviewId, setMyReviewId] = useState<string | null>(null);
  const [stars, setStars] = useState(initialStars);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ao abrir: procura a avaliação que a pessoa já tem deste jogo para editar
  useEffect(() => {
    if (!visible || !user) return;
    setError(null);
    setLoading(true);
    api
      .get<ApiReview[]>(`/api/v1/reviews/game/${gameId}?limit=100`)
      .then((list) => {
        const mine = list.find((r) => r.user_id === user.id);
        setMyReviewId(mine?.id ?? null);
        setStars(mine ? Math.max(1, Math.round(mine.rating / 2)) : initialStars);
        setText(mine?.body ?? "");
      })
      .catch(() => {
        setMyReviewId(null);
        setStars(initialStars);
      })
      .finally(() => setLoading(false));
  }, [visible, gameId, user, initialStars]);

  const save = async () => {
    // TEXTOS EDITÁVEIS
    if (stars === 0) return setError("Selecione uma nota de 1 a 5 estrelas.");
    if (text.trim().length < MIN_COMMENT_LENGTH)
      return setError(`O comentário precisa ter pelo menos ${MIN_COMMENT_LENGTH} caracteres.`);
    setSaving(true);
    setError(null);
    try {
      const body = { rating: starsToApiRating(stars), body: text.trim() };
      if (myReviewId) await api.patch(`/api/v1/reviews/${myReviewId}`, body);
      else await api.post("/api/v1/reviews", { game_id: gameId, ...body });
      refreshMyReviews().catch(() => {});
      onSaved?.(stars);
      onClose();
    } catch (e: any) {
      setError(actionErrorMessage(e, "Não foi possível enviar o comentário.", refreshMe));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.header}>
            {/* TEXTO EDITÁVEL */}
            <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
              {myReviewId ? "Editar sua avaliação" : "Sua avaliação"} · {gameTitle}
            </Text>
            <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Fechar">
              <Ionicons name="close" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color={colors.accent} style={{ marginVertical: 24 }} />
          ) : (
            <>
              <View style={{ alignItems: "center" }}>
                <StarRating rating={stars} size={30} onRate={setStars} />
              </View>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="O que você achou do jogo?"
                placeholderTextColor={colors.textSecondary}
                multiline
                maxLength={5000}
                textAlignVertical="top"
                autoFocus
                style={[
                  styles.input,
                  { color: colors.textPrimary, backgroundColor: colors.inputBackground, borderColor: colors.cardBorder },
                ]}
              />
              {!!error && <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text>}
              <TouchableOpacity
                onPress={save}
                disabled={saving}
                style={[styles.button, { backgroundColor: colors.accent }]}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>{myReviewId ? "Salvar alterações" : "Publicar comentário"}</Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flex: 1, fontSize: 15, fontWeight: "700" },
  input: { minHeight: 120, maxHeight: 220, borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14 },
  button: { borderRadius: 8, paddingVertical: 12, alignItems: "center" },
  buttonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
});
