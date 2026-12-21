import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, FlatList, Switch, ActivityIndicator, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import Screen from "../components/Screen";
import TopBar from "../components/TopBar";
import BottomTabs from "../components/BottomTabs";
import ReportModal from "../components/ReportModal";
import FeedReviewCard from "../components/feed/FeedReviewCard";
import FeedInviteCard from "../components/feed/FeedInviteCard";
import FeedEndCard from "../components/feed/FeedEndCard";
import CommentSheet from "../components/CommentSheet";
import { useAppTheme } from "../theme/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { loadFeedInvites, saveFeedInvites } from "../services/preferences";
import { ApiFeedGameRating, ApiFeedInviteGame, ApiFeedPage, ApiReview, ReportReason } from "../types";
import { useIsWide } from "../utils/useLayout";
import { actionErrorMessage } from "../utils/errors";

// ============================================================
// FEED — rota "/feed" (aba Feed). Um comentário por tela, deslizando na vertical (estilo Reels).
// API: GET /api/v1/feed?seed=&page=&invites= — a "semente" sorteia a ordem da rodada;
// mesma semente = mesma ordem, então as páginas nunca repetem comentário.
// Quando a rodada acaba: cartão "Você viu tudo" e o feed recomeça com outra semente.
// Convites para avaliar (opcionais): interruptor "Convites" no topo, salvo no aparelho.
// ============================================================

type Entry =
  | { key: string; kind: "review"; review: ApiReview; rating: ApiFeedGameRating | null }
  | { key: string; kind: "invite"; game: ApiFeedInviteGame; rating: ApiFeedGameRating | null }
  | { key: string; kind: "end" };

const newSeed = () => Math.floor(Math.random() * 1_000_000_000);

export default function Feed() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { user, refreshMe } = useAuth();
  const canComment = user?.isMuted !== true;

  const [height, setHeight] = useState(0);
  // Site em tela larga: no lugar do deslizar estilo Reels (ruim com mouse), uma lista
  // rolável de cartões com altura fixa, centralizada
  const wide = useIsWide();
  const cardHeight = wide ? Math.min(height - 2 * WIDE_GAP, WIDE_CARD_MAX_HEIGHT) : height;
  const [entries, setEntries] = useState<Entry[]>([]);
  const [invites, setInvites] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<string[]>([]);
  const [reportTarget, setReportTarget] = useState<ApiReview | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [commentTarget, setCommentTarget] = useState<{ gameId: string; gameTitle: string } | null>(null);

  // Posição da sessão: semente da rodada, página e número da rodada (para chaves únicas)
  const cursor = useRef({ seed: newSeed(), page: 0, round: 0, busy: false, generation: 0 });
  const listRef = useRef<FlatList<Entry>>(null);

  useEffect(() => {
    loadFeedInvites().then(setInvites);
  }, []);

  const loadMore = useCallback(async () => {
    const c = cursor.current;
    if (c.busy || invites === null || empty) return;
    c.busy = true;
    const generation = c.generation;
    setLoading(true);
    try {
      const data = await api.get<ApiFeedPage>(
        `/api/v1/feed?seed=${c.seed}&page=${c.page}&invites=${invites ? "true" : "false"}`
      );
      if (generation !== cursor.current.generation) return; // o feed foi reiniciado enquanto carregava
      const round = c.round;
      const page = c.page;
      const fresh: Entry[] = data.items.map((item, i) =>
        item.kind === "review"
          ? { key: `${round}-${page}-r-${item.review.id}`, kind: "review", review: item.review, rating: item.game_rating ?? null }
          : {
              key: `${round}-${page}-i-${i}-${item.game.id}`,
              kind: "invite",
              game: item.game,
              rating: item.game_rating ?? null,
            }
      );
      const hasReviews = data.items.some((item) => item.kind === "review");
      if (!hasReviews && page === 0) {
        // Nenhum comentário de outras pessoas ainda: mostra o estado vazio (e convites, se vierem)
        setEmpty(true);
        setEntries(fresh);
        return;
      }
      if (data.has_more) {
        c.page += 1;
        setEntries((list) => [...list, ...fresh]);
      } else {
        // Fim da rodada: cartão de fim e nova semente para recomeçar em outra ordem
        setEntries((list) => [...list, ...fresh, { key: `${round}-end`, kind: "end" }]);
        c.seed = newSeed();
        c.page = 0;
        c.round += 1;
      }
      setError(null);
    } catch (e: any) {
      if (generation === cursor.current.generation) setError(e?.message ?? "Não foi possível carregar o feed.");
    } finally {
      if (generation === cursor.current.generation) {
        c.busy = false;
        setLoading(false);
      }
    }
  }, [invites, empty]);

  // Primeira página (e de novo sempre que o feed é reiniciado)
  useEffect(() => {
    if (invites !== null && entries.length === 0 && !empty) loadMore();
  }, [invites, entries.length, empty, loadMore]);

  const restart = (nextInvites: boolean) => {
    cursor.current = { seed: newSeed(), page: 0, round: 0, busy: false, generation: cursor.current.generation + 1 };
    setEmpty(false);
    setError(null);
    setEntries([]);
    setInvites(nextInvites);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const toggleInvites = (value: boolean) => {
    saveFeedInvites(value);
    restart(value);
  };

  const submitReport = async (reason: ReportReason) => {
    if (!reportTarget) return;
    setReporting(true);
    setReportError(null);
    try {
      await api.post(`/api/v1/reviews/${reportTarget.id}/report`, { reason });
      setReportedIds((ids) => [...ids, reportTarget.id]);
      setReportTarget(null);
    } catch (e: any) {
      setReportError(actionErrorMessage(e, "Não foi possível enviar a denúncia.", refreshMe));
    } finally {
      setReporting(false);
    }
  };

  const renderItem = ({ item }: { item: Entry }) => {
    if (item.kind === "end") return <FeedEndCard height={cardHeight} />;
    if (item.kind === "invite")
      return (
        <FeedInviteCard
          game={item.game}
          gameRating={item.rating}
          height={cardHeight}
          onOpenGame={() => router.push(`/jogo/${item.game.id}`)}
        />
      );
    const review = item.review;
    return (
      <FeedReviewCard
        review={review}
        gameRating={item.rating}
        height={cardHeight}
        reported={reportedIds.includes(review.id)}
        canComment={canComment}
        onComment={() => setCommentTarget({ gameId: review.game_id, gameTitle: review.game_title ?? "Jogo" })}
        onOpenGame={() => router.push(`/jogo/${review.game_id}`)}
        onOpenProfile={() => router.push(`/perfil-publico/${review.user_id}`)}
        onReport={() => {
          setReportError(null);
          setReportTarget(review);
        }}
      />
    );
  };

  return (
    <Screen>
      <TopBar />
      <View style={[styles.header, { borderColor: colors.cardBorder }]}>
        {/* TEXTOS EDITÁVEIS */}
        <Text style={[styles.title, { color: colors.textPrimary }]}>Feed</Text>
        <View style={styles.toggle}>
          <Text style={{ color: colors.textSecondary, fontSize: 12 }} maxFontSizeMultiplier={1.3}>
            Convites para avaliar
          </Text>
          <Switch
            value={!!invites}
            onValueChange={toggleInvites}
            disabled={invites === null}
            trackColor={{ true: colors.accent, false: colors.cardBorder }}
            thumbColor="#FFFFFF"
            accessibilityLabel="Mostrar convites para avaliar"
          />
        </View>
      </View>

      <View style={{ flex: 1 }} onLayout={(e) => setHeight(Math.round(e.nativeEvent.layout.height))}>
        {height > 0 && (
          <FlatList
            ref={listRef}
            data={entries}
            keyExtractor={(item) => item.key}
            renderItem={renderItem}
            pagingEnabled={!wide}
            snapToInterval={wide ? undefined : height}
            snapToAlignment="start"
            decelerationRate={wide ? "normal" : "fast"}
            showsVerticalScrollIndicator={wide}
            contentContainerStyle={wide ? styles.wideList : undefined}
            CellRendererComponent={wide ? WideCell : undefined}
            getItemLayout={(_, index) =>
              wide
                ? { length: cardHeight + WIDE_GAP, offset: WIDE_GAP + (cardHeight + WIDE_GAP) * index, index }
                : { length: height, offset: height * index, index }
            }
            onEndReached={loadMore}
            onEndReachedThreshold={2}
            windowSize={5}
            ListEmptyComponent={
              <View style={[styles.center, { height }]}>
                {loading ? (
                  <ActivityIndicator color={colors.accent} />
                ) : error ? (
                  <>
                    <Text style={{ color: colors.danger, fontSize: 13, textAlign: "center" }}>{error}</Text>
                    <TouchableOpacity onPress={loadMore} style={[styles.retry, { borderColor: colors.accent }]}>
                      <Text style={{ color: colors.accent, fontWeight: "700" }}>Tentar de novo</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  // TEXTO EDITÁVEL
                  <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "center" }}>
                    Ainda não há comentários de outras pessoas. Avalie um jogo e volte mais tarde!
                  </Text>
                )}
              </View>
            }
            ListFooterComponent={
              entries.length > 0 && error ? (
                <TouchableOpacity onPress={loadMore} style={[styles.retry, { borderColor: colors.accent, alignSelf: "center" }]}>
                  <Text style={{ color: colors.accent, fontWeight: "700" }}>Tentar de novo</Text>
                </TouchableOpacity>
              ) : null
            }
          />
        )}
      </View>

      {commentTarget && (
        <CommentSheet
          visible
          gameId={commentTarget.gameId}
          gameTitle={commentTarget.gameTitle}
          onClose={() => setCommentTarget(null)}
        />
      )}
      <ReportModal
        visible={!!reportTarget}
        submitting={reporting}
        error={reportError}
        onSubmit={submitReport}
        onCancel={() => setReportTarget(null)}
      />
      <BottomTabs />
    </Screen>
  );
}

// Site em tela larga: altura máxima de cada cartão e o espaço entre eles
const WIDE_CARD_MAX_HEIGHT = 720;
const WIDE_GAP = 20;

// Cada cartão do feed no site: largura de celular, cantos arredondados, espaço embaixo
function WideCell({ style, children, ...rest }: React.ComponentProps<typeof View>) {
  return (
    <View {...rest} style={[style, styles.wideCell]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wideList: { paddingTop: WIDE_GAP },
  wideCell: { width: "100%", maxWidth: 560, alignSelf: "center", marginBottom: WIDE_GAP, borderRadius: 16, overflow: "hidden" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 17, fontWeight: "700" },
  toggle: { flexDirection: "row", alignItems: "center", gap: 6 },
  center: { alignItems: "center", justifyContent: "center", paddingHorizontal: 32, gap: 12 },
  retry: { borderWidth: 1, borderRadius: 8, paddingVertical: 9, paddingHorizontal: 18 },
});
