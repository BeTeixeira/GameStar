import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Switch,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useLibrary } from "../context/LibraryContext";
import { useGames } from "../context/GamesContext";
import { useShareReview } from "../context/ShareReviewContext";
import { api } from "../services/api";
import { clearCommentDraft, loadCommentDraft, saveCommentDraft } from "../services/commentDrafts";
import { ApiReview, MAX_COMMENT_LENGTH, MIN_COMMENT_LENGTH, starsToApiRating } from "../types";
import { FORBIDDEN_MESSAGE } from "../utils/errors";
import StarRating from "./StarRating";
import { useIsWide } from "../utils/useLayout";

// ============================================================
// JANELA DE ESCRITA DE COMENTÁRIO — usada na página do jogo e no Feed.
// É a avaliação do jogo (1 por pessoa por jogo): se a pessoa já avaliou, abre
// preenchida para editar, inclusive o "Contém spoiler".
// Fechar com texto escrito guarda um rascunho por jogo (src/services/commentDrafts.ts).
// API: POST /reviews (nova) ou PATCH /reviews/{id} (editar).
// ============================================================

type Props = {
  visible: boolean;
  gameId: string;
  gameTitle: string;
  initialStars?: number;
  onClose: () => void;
  onSaved?: (review: ApiReview) => void;
};

type Existing = { id: string; stars: number; text: string; spoiler: boolean };

export default function CommentSheet({ visible, gameId, gameTitle, initialStars = 0, onClose, onSaved }: Props) {
  const { colors } = useAppTheme();
  const wide = useIsWide();
  const { user, refreshMe } = useAuth();
  const { myReviewFor, refreshMyReviews } = useLibrary();
  const { getGame } = useGames();
  const { offerShare } = useShareReview();
  const [loading, setLoading] = useState(false);
  const [existing, setExisting] = useState<Existing | null>(null);
  const [stars, setStars] = useState(initialStars);
  const [text, setText] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saved = useRef(false);

  // Ao abrir: acha a avaliação que a pessoa já tem deste jogo e aplica o rascunho, se houver
  useEffect(() => {
    if (!visible || !user) return;
    saved.current = false;
    setError(null);
    const apply = (found: Existing | null) => {
      const draft = loadCommentDraft(gameId);
      setExisting(found);
      setStars(draft?.stars || found?.stars || initialStars);
      setText(draft?.text ?? found?.text ?? "");
      setSpoiler(draft?.spoiler ?? found?.spoiler ?? false);
    };
    const known = myReviewFor(gameId);
    if (known) {
      apply({ id: known.id, stars: known.rating, text: known.body, spoiler: known.isSpoiler });
      return;
    }
    setLoading(true);
    api
      .get<ApiReview[]>(`/api/v1/reviews/game/${gameId}?limit=100`)
      .then((list) => {
        const mine = list.find((r) => r.user_id === user.id);
        apply(
          mine
            ? {
                id: mine.id,
                stars: Math.max(1, Math.round(mine.rating / 2)),
                text: mine.body ?? "",
                spoiler: mine.is_spoiler ?? false,
              }
            : null
        );
      })
      .catch(() => apply(null))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, gameId, user?.id]);

  const close = () => {
    if (!saved.current) saveCommentDraft(gameId, { text, stars, spoiler });
    onClose();
  };

  const trimmed = text.trim();
  const canPublish = trimmed.length > 0 && text.length <= MAX_COMMENT_LENGTH && !saving && !loading;

  const publish = async () => {
    if (!canPublish) return;
    // TEXTOS EDITÁVEIS
    if (stars === 0) return setError("Escolha uma nota de 1 a 5 estrelas.");
    if (trimmed.length < MIN_COMMENT_LENGTH)
      return setError(`O comentário precisa ter pelo menos ${MIN_COMMENT_LENGTH} caracteres.`);
    setSaving(true);
    setError(null);
    try {
      const body = { rating: starsToApiRating(stars), body: trimmed, is_spoiler: spoiler };
      const review = existing
        ? await api.patch<ApiReview>(`/api/v1/reviews/${existing.id}`, body)
        : await api.post<ApiReview>("/api/v1/reviews", { game_id: gameId, ...body });
      saved.current = true;
      clearCommentDraft(gameId);
      refreshMyReviews().catch(() => {});
      onSaved?.(review);
      onClose();
      // ao terminar: "Avaliação publicada!" com o botão de compartilhar o cartão
      offerShare({ gameTitle, cover: getGame(gameId)?.image?.uri ?? null, rating: stars, body: trimmed });
    } catch (e: any) {
      if (e?.status === 403) {
        refreshMe().catch(() => {});
        setError(FORBIDDEN_MESSAGE);
      } else {
        setError("Não foi possível publicar seu comentário. Tente novamente.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    // Site em tela larga: em vez da aba que sobe de baixo de ponta a ponta, uma janela
    // quadrada no meio da tela
    <Modal visible={visible} transparent animationType={wide ? "fade" : "slide"} onRequestClose={close}>
      <KeyboardAvoidingView style={[styles.overlay, wide && styles.overlayWide]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Fechar" />
        <View style={[styles.sheet, wide && styles.sheetWide, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.header}>
            {/* TEXTO EDITÁVEL */}
            <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
              {existing ? "Editar sua opinião sobre " : "Sua opinião sobre "}
              {gameTitle}
            </Text>
            <TouchableOpacity onPress={close} hitSlop={12} accessibilityLabel="Fechar">
              <Ionicons name="close" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color={colors.accent} style={{ marginVertical: 24 }} />
          ) : (
            <>
              <View style={{ alignItems: "center" }} accessibilityLabel={`Nota: ${stars} de 5 estrelas`}>
                <StarRating rating={stars} size={34} onRate={setStars} />
              </View>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="O que você achou do jogo?"
                placeholderTextColor={colors.textSecondary}
                multiline
                maxLength={MAX_COMMENT_LENGTH}
                textAlignVertical="top"
                autoFocus
                selectionColor={colors.accent}
                accessibilityLabel="Texto do comentário"
                style={[
                  styles.input,
                  wide && styles.inputWide,
                  { color: colors.textPrimary, backgroundColor: colors.inputBackground, borderColor: colors.cardBorder },
                ]}
              />
              <Text style={[styles.counter, { color: colors.textSecondary }]}>
                {text.length}/{MAX_COMMENT_LENGTH}
              </Text>

              <View style={styles.spoilerRow}>
                <View style={{ flex: 1 }}>
                  {/* TEXTOS EDITÁVEIS */}
                  <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "600" }}>Contém spoiler</Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                    O texto ficará oculto até alguém tocar.
                  </Text>
                </View>
                <Switch
                  value={spoiler}
                  onValueChange={setSpoiler}
                  trackColor={{ true: colors.accent, false: colors.cardBorder }}
                  thumbColor="#FFFFFF"
                  accessibilityLabel="Contém spoiler"
                />
              </View>

              {!!error && <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text>}

              <View style={styles.actions}>
                <TouchableOpacity
                  onPress={close}
                  disabled={saving}
                  style={[styles.secondary, { borderColor: colors.cardBorder }]}
                >
                  <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "600" }}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={publish}
                  disabled={!canPublish}
                  accessibilityState={{ disabled: !canPublish }}
                  style={[styles.primary, { backgroundColor: colors.accent, opacity: canPublish ? 1 : 0.45 }]}
                >
                  {saving ? (
                    <ActivityIndicator color={colors.onAccent} />
                  ) : (
                    <Text style={[styles.primaryText, { color: colors.onAccent }]}>{existing ? "Salvar" : "Publicar"}</Text>
                  )}
                </TouchableOpacity>
              </View>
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
  overlayWide: { justifyContent: "center", alignItems: "center", padding: 24 },
  sheetWide: { width: "100%", maxWidth: 540, height: 540, maxHeight: "100%", borderRadius: 18, padding: 22 },
  inputWide: { flex: 1, minHeight: 220 },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: "700" },
  input: { minHeight: 120, maxHeight: 220, borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14 },
  counter: { fontSize: 11, alignSelf: "flex-end", marginTop: -6 },
  spoilerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  actions: { flexDirection: "row", gap: 10 },
  secondary: { flex: 1, borderWidth: 1, borderRadius: 10, paddingVertical: 12, alignItems: "center", justifyContent: "center" },
  primary: { flex: 2, borderRadius: 10, paddingVertical: 12, alignItems: "center", justifyContent: "center", minHeight: 46 },
  primaryText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
});
