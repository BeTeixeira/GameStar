import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, FlatList, Switch, ActivityIndicator, TouchableOpacity, StyleSheet, Platform, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import StarField from "../components/StarField";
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
import { useGames } from "../context/GamesContext";
import { useLibrary } from "../context/LibraryContext";
import FilterPills from "../components/FilterPills";
import FriendsPlayingStrip, { FRIENDS_STRIP_HEIGHT } from "../components/feed/FriendsPlayingStrip";
import { useSocialList } from "../services/social";
import { PLAYING_INVITE_AFTER, withPlayingInvite } from "../utils/social";
import { api } from "../services/api";
import { loadFeedInvites, saveFeedInvites } from "../services/preferences";
import {
  ApiFeedGameRating,
  ApiFeedInviteGame,
  ApiFeedPage,
  ApiFriend,
  ApiFriendPlaying,
  ApiReview,
  FriendPlaying,
  mapApiFriendPlaying,
  ReportReason,
} from "../types";
import { useIsWide, WebPressState } from "../utils/useLayout";
import { actionErrorMessage } from "../utils/errors";

// ============================================================
// FEED — rota "/feed" (aba Feed). Um comentário por tela, deslizando na vertical (estilo Reels).
// API: GET /api/v1/feed?seed=&page=&invites=&scope= — a "semente" sorteia a ordem da rodada;
// mesma semente = mesma ordem, então as páginas nunca repetem comentário.
// Quando a rodada acaba: cartão "Você viu tudo" e o feed recomeça com outra semente.
// Convites para avaliar (opcionais): interruptor "Convites" no topo, salvo no aparelho.
// NO CELULAR: filtros Tudo | Amigos | Especialistas, a faixa "Amigos jogando agora" junto do
// primeiro cartão e o convite "Você está jogando X" (jogo em "Jogando" ainda sem nota).
// ============================================================

type Entry =
  | { key: string; kind: "review"; review: ApiReview; rating: ApiFeedGameRating | null }
  | { key: string; kind: "invite"; game: ApiFeedInviteGame; rating: ApiFeedGameRating | null; playing?: boolean }
  | { key: string; kind: "end" };

type Scope = "all" | "friends" | "experts";

// TEXTOS EDITÁVEIS — filtros do Feed e o aviso quando não há nada no filtro
const SCOPES: { value: Scope; label: string }[] = [
  { value: "all", label: "Tudo" },
  { value: "friends", label: "Amigos" },
  { value: "experts", label: "Especialistas" },
];
const EMPTY_TEXT: Record<Scope, string> = {
  all: "Ainda não há comentários de outras pessoas. Avalie um jogo e volte mais tarde!",
  friends: "Seus amigos ainda não comentaram nenhum jogo.",
  experts: "Ainda não há análises de especialistas.",
};
// Em telas muito baixas a faixa dos amigos não cabe junto do cartão
const MIN_HEIGHT_FOR_STRIP = 440;

const friendId = (f: ApiFriend) => f.user.id;
const newSeed = () => Math.floor(Math.random() * 1_000_000_000);

export default function Feed() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { user, isExpert, refreshMe } = useAuth();
  const canComment = user?.isMuted !== true;

  const [height, setHeight] = useState(0);
  // Site em tela larga: um cartão por vez, centralizado, sobre o céu de estrelas do tema.
  // A rodinha do mouse, as setas do teclado e os botões ▲▼ passam para o cartão seguinte
  // (cada passo para certinho no centro, como o deslizar do celular).
  const wide = useIsWide();
  const cardHeight = wide ? Math.min(height - 2 * WIDE_GAP, WIDE_CARD_MAX_HEIGHT) : height;
  const [current, setCurrent] = useState(0);
  const currentRef = useRef(0);
  const wheelLock = useRef(0);
  const wideCell = useMemo(() => makeWideCell(height), [height]);
  const [scope, setScope] = useState<Scope>("all");
  const { getGame } = useGames();
  const { statuses, setStatus, myReviewFor } = useLibrary();
  // Especialista não tem amigos nem lista
  const withFriends = !wide && !isExpert;
  const { items: playing } = useSocialList<ApiFriendPlaying, FriendPlaying>(
    withFriends ? "/api/v1/friends/playing" : null,
    mapApiFriendPlaying
  );
  const { items: friendList } = useSocialList<ApiFriend, string>(withFriends ? "/api/v1/friends" : null, friendId);
  const friendIds = useMemo(() => new Set(friendList ?? []), [friendList]);
  const strip = playing !== null && playing.length > 0 && height >= MIN_HEIGHT_FOR_STRIP ? playing : null;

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
  const entriesRef = useRef<Entry[]>([]);
  entriesRef.current = entries;

  // Site: vai para o cartão anterior/seguinte e centraliza
  const goTo = useCallback((index: number) => {
    const last = entriesRef.current.length - 1;
    if (last < 0) return;
    const next = Math.max(0, Math.min(index, last));
    currentRef.current = next;
    setCurrent(next);
    listRef.current?.scrollToIndex({ index: next, animated: true });
  }, []);

  // Site: rodinha do mouse e teclado (↑ ↓ PageUp PageDown) andam um cartão por vez
  useEffect(() => {
    if (!wide || Platform.OS !== "web" || height === 0) return;
    const node = (listRef.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
    if (!node) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 4) return;
      e.preventDefault();
      const now = Date.now();
      if (now < wheelLock.current) return; // um gesto de rodinha = um cartão
      wheelLock.current = now + 650;
      goTo(currentRef.current + (e.deltaY > 0 ? 1 : -1));
    };
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        goTo(currentRef.current + 1);
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        goTo(currentRef.current - 1);
      }
    };
    // Se a página rolar por outro motivo (barra de rolagem, foco num botão ao fechar uma
    // janela), quando a rolagem para o feed volta a centralizar o cartão mais próximo
    let settle: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        const index = Math.round(node.scrollTop / height);
        currentRef.current = index;
        setCurrent(index);
        if (Math.abs(node.scrollTop - index * height) > 2) node.scrollTo({ top: index * height, behavior: "smooth" });
      }, 180);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    node.addEventListener("scroll", onScroll);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(settle);
      node.removeEventListener("wheel", onWheel);
      node.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, [wide, height, goTo]);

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
        `/api/v1/feed?seed=${c.seed}&page=${c.page}&invites=${invites ? "true" : "false"}${scope === "all" ? "" : `&scope=${scope}`}`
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
  }, [invites, empty, scope]);

  // Convite "Você está jogando X": jogo em "Jogando" que a pessoa ainda não avaliou. A lista e as
  // notas dela podem chegar depois do Feed, então espera um instante sem mudança; se a pessoa
  // já passou da posição do convite, ele não entra (não empurra o cartão que está na tela).
  const playingGame = useMemo(() => {
    if (!withFriends) return null;
    const id = Object.keys(statuses).find((g) => statuses[g] === "playing" && !myReviewFor(g) && !!getGame(g));
    return id ? (getGame(id) ?? null) : null;
  }, [withFriends, statuses, myReviewFor, getGame]);
  const hasEntries = entries.length > 0;
  useEffect(() => {
    if (!playingGame || !invites || scope !== "all" || !hasEntries) return;
    const timer = setTimeout(() => {
      if (currentRef.current >= PLAYING_INVITE_AFTER) return;
      setEntries((list) => {
        if (list.some((e) => e.kind === "invite" && e.playing)) return list;
        const game = { id: playingGame.id, title: playingGame.title, cover_image_url: playingGame.image?.uri ?? null, review_count: 0 };
        // sem repetir o jogo se a API também sorteou o convite dele
        const others = list.filter((e) => e.kind !== "invite" || e.game.id !== game.id);
        return withPlayingInvite<Entry>(others, { key: `playing-${game.id}`, kind: "invite", game, rating: null, playing: true });
      });
    }, 800);
    return () => clearTimeout(timer);
  }, [playingGame, invites, scope, hasEntries]);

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
    currentRef.current = 0;
    setCurrent(0);
  };

  const changeScope = (next: Scope) => {
    if (next === scope || invites === null) return;
    setScope(next);
    restart(invites);
  };

  // "Útil" com resposta imediata; se a API recusar, volta como estava
  const patchReview = (id: string, change: (r: ApiReview) => ApiReview) =>
    setEntries((list) => list.map((e) => (e.kind === "review" && e.review.id === id ? { ...e, review: change(e.review) } : e)));
  const toggleLike = async (review: ApiReview) => {
    const liked = !review.liked_by_me;
    patchReview(review.id, (r) => ({ ...r, liked_by_me: liked, like_count: Math.max(0, (r.like_count ?? 0) + (liked ? 1 : -1)) }));
    try {
      if (liked) await api.post(`/api/v1/reviews/${review.id}/like`, {});
      else await api.delete(`/api/v1/reviews/${review.id}/like`);
    } catch {
      patchReview(review.id, (r) => ({ ...r, liked_by_me: review.liked_by_me, like_count: review.like_count }));
    }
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

  const openGame = (id: string) => router.push(`/jogo/${id}`);
  const stripView = strip && (
    <FriendsPlayingStrip items={strip} onOpenGame={openGame} onSeeAll={() => router.replace("/amigos")} />
  );

  // A faixa dos amigos divide a altura com o primeiro cartão: rolou, ela sai da tela
  const renderItem = ({ item, index }: { item: Entry; index: number }) =>
    index === 0 && stripView ? (
      <View style={{ height }}>
        {stripView}
        {renderCard(item, height - FRIENDS_STRIP_HEIGHT)}
      </View>
    ) : (
      renderCard(item, cardHeight)
    );

  const renderCard = (item: Entry, itemHeight: number) => {
    if (item.kind === "end") return <FeedEndCard height={itemHeight} />;
    if (item.kind === "invite")
      return (
        <FeedInviteCard
          game={item.game}
          gameRating={item.rating}
          height={itemHeight}
          playing={item.playing}
          onOpenGame={() => router.push(`/jogo/${item.game.id}`)}
        />
      );
    const review = item.review;
    const status = statuses[review.game_id];
    return (
      <FeedReviewCard
        review={review}
        gameRating={item.rating}
        height={itemHeight}
        social={
          wide
            ? undefined
            : {
                isFriend: friendIds.has(review.user_id),
                onToggleLike: () => toggleLike(review),
                listed: !status ? null : status === "plan_to_play" ? "later" : "other",
                onToggleLater: isExpert
                  ? undefined
                  : () => setStatus(review.game_id, status ? null : "plan_to_play").catch(() => {}),
              }
        }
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
    // Site: céu de estrelas do tema atrás dos cartões (no celular cada cartão cobre a tela)
    <Screen webBackground={<StarField count={160} />}>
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
      {/* FILTROS — só no celular; especialista não tem amigos */}
      {!wide && (
        <View style={[styles.filters, { borderColor: colors.cardBorder }]}>
          <FilterPills<Scope>
            options={isExpert ? SCOPES.filter((s) => s.value !== "friends") : SCOPES}
            selected={scope}
            onSelect={changeScope}
            sidePadding={16}
          />
        </View>
      )}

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
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            CellRendererComponent={wide ? wideCell : undefined}
            // Site: cada cartão ocupa a altura toda da área (o cartão fica no meio dela)
            getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
            onMomentumScrollEnd={(e) => {
              const index = Math.round(e.nativeEvent.contentOffset.y / height);
              currentRef.current = index;
              setCurrent(index);
            }}
            onEndReached={loadMore}
            onEndReachedThreshold={2}
            windowSize={5}
            ListEmptyComponent={
              <View style={{ height }}>
              {stripView}
              <View style={[styles.center, { flex: 1 }]}>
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
                    {EMPTY_TEXT[scope]}
                  </Text>
                )}
              </View>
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
        {wide && entries.length > 1 && (
          // Setas para subir e descer um cartão (ao lado do cartão)
          <View style={styles.arrows}>
            <FeedArrow icon="chevron-up" label="Cartão anterior" disabled={current <= 0} onPress={() => goTo(current - 1)} />
            <FeedArrow icon="chevron-down" label="Próximo cartão" disabled={current >= entries.length - 1} onPress={() => goTo(current + 1)} />
          </View>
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

// Cada cartão do feed no site: largura de celular, cantos arredondados, no meio da altura.
// O espaço do cartão tem a altura toda da área, para cada passo parar com ele centralizado.
function makeWideCell(slotHeight: number) {
  return function WideCell({ style, children, ...rest }: React.ComponentProps<typeof View>) {
    return (
      <View {...rest} style={[style, styles.wideSlot, { height: slotHeight }]}>
        <View style={styles.wideCell}>{children}</View>
      </View>
    );
  };
}

function FeedArrow({ icon, label, disabled, onPress }: { icon: "chevron-up" | "chevron-down"; label: string; disabled: boolean; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}>
      {({ hovered }: WebPressState) => (
        <View
          style={[
            styles.arrow,
            {
              backgroundColor: hovered && !disabled ? colors.accent : colors.card,
              borderColor: colors.cardBorder,
              opacity: disabled ? 0.35 : 1,
            },
          ]}
        >
          <Ionicons name={icon} size={22} color={hovered && !disabled ? colors.onAccent : colors.textPrimary} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wideSlot: { justifyContent: "center", alignItems: "center", paddingHorizontal: 16 },
  wideCell: { width: "100%", maxWidth: 600, borderRadius: 16, overflow: "hidden" },
  arrows: { position: "absolute", right: 24, top: 0, bottom: 0, justifyContent: "center", gap: 12 },
  arrow: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filters: { paddingTop: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 17, fontWeight: "700" },
  toggle: { flexDirection: "row", alignItems: "center", gap: 6 },
  center: { alignItems: "center", justifyContent: "center", paddingHorizontal: 32, gap: 12 },
  retry: { borderWidth: 1, borderRadius: 8, paddingVertical: 9, paddingHorizontal: 18 },
});
