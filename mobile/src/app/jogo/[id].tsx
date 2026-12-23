import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Share,
  StyleSheet,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import { useAppTheme } from "../../theme/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { useGames } from "../../context/GamesContext";
import { LibraryStatus, STATUS_LABELS, useLibrary } from "../../context/LibraryContext";
import { useFollow } from "../../context/FollowContext";
import { api } from "../../services/api";
import { ApiGameFriendsSummary, ApiGameRating, ApiReview, Review, ReportReason, mapApiReview } from "../../types";
import Screen from "../../components/Screen";
import BottomTabs from "../../components/BottomTabs";
import StarRating from "../../components/StarRating";
import FilterPills from "../../components/FilterPills";
import ReportModal from "../../components/ReportModal";
import Tag from "../../components/Tag";
import CommentSheet from "../../components/CommentSheet";
import { useShareReview } from "../../context/ShareReviewContext";
import GameBanner from "../../components/game/GameBanner";
import CommentTabs, { CommentTab, GameTab } from "../../components/game/CommentTabs";
import GameHeroHeader from "../../components/game/GameHeroHeader";
import GameInfoPanel from "../../components/game/GameInfoPanel";
import { useLayout, WEB_CONTENT_MAX_WIDTH } from "../../utils/useLayout";
import CommentCard from "../../components/game/CommentCard";
import CommentMenu, { CommentMenuOption } from "../../components/game/CommentMenu";
import CommentSkeleton from "../../components/game/CommentSkeleton";
import CommentComposerBar from "../../components/game/CommentComposerBar";
import FriendsSummaryCard from "../../components/game/FriendsSummaryCard";
import GameFriendsSheet from "../../components/game/GameFriendsSheet";
import ExpertReviewCard from "../../components/game/ExpertReviewCard";
import GameDetailsSheet, { RatingStats } from "../../components/game/GameDetailsSheet";
import { confirmAction } from "../../utils/confirm";
import { actionErrorMessage } from "../../utils/errors";

// ============================================================
// PÁGINA DO JOGO — rota "/jogo/<id>". Os comentários vêm primeiro:
//   faixa com capa e voltar → resumo (nota, nº de comentários, "Detalhes ›") →
//   status na lista → amigos que jogaram → análise de especialista → abas Comentários | Amigos (fixas ao rolar) → lista.
// Capa grande, sinopse, fotos e notas detalhadas ficam em "Detalhes ›".
// NO SITE EM TELA LARGA: arte larga com capa, botões e "Amigos que jogaram" (GameHeroHeader),
//   abas Comentários | Amigos | Notas | Sinopse e comentários em duas colunas.
// Cada aba guarda sua lista, filtro e posição da rolagem ao alternar.
// API: GET /reviews/game/{id}?sort=recent|useful&friends_only=&skip=&limit=20,
//      GET /reviews/game/{id}/ratings (notas da média, inclusive de comentários escondidos),
//      GET /games/{id}/friends, POST/DELETE /reviews/{id}/like.
// ============================================================

const PAGE_SIZE = 20;
// A nota e a contagem usam as 100 avaliações mais recentes (mesma regra de antes)
const STATS_LIMIT = 100;

type Sort = "recent" | "useful";
type ListState = { items: Review[]; loading: boolean; loaded: boolean; hasMore: boolean; error: string | null };
type Row =
  | { kind: "tabs" }
  | { kind: "sorts" }
  | { kind: "review"; review: Review }
  | { kind: "pair"; reviews: Review[] } // site em tela larga: dois comentários lado a lado
  | { kind: "info"; show: "notes" | "synopsis" } // site em tela larga: abas Notas e Sinopse
  | { kind: "skeleton"; index: number }
  | { kind: "empty" }
  | { kind: "error"; message: string }
  | { kind: "more" };

const EMPTY_LIST: ListState = { items: [], loading: false, loaded: false, hasMore: true, error: null };

const STATUS_OPTIONS = (Object.keys(STATUS_LABELS) as LibraryStatus[]).map((value) => ({
  value,
  label: STATUS_LABELS[value],
}));

// TEXTOS EDITÁVEIS — filtros da aba Comentários
const SORT_OPTIONS: { value: Sort; label: string }[] = [
  { value: "recent", label: "Recentes" },
  { value: "useful", label: "Mais úteis" },
];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
type Rated = { rating: number; isExpert: boolean }; // rating em estrelas (1–5)
const average = (list: Rated[]) => (list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : null);

export default function DetalheJogo() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, isExpert, canModerate, refreshMe } = useAuth();
  const isMuted = user?.isMuted === true;
  const { getGame, isLoading: gamesLoading } = useGames();
  const { statuses, setStatus, myReviewFor, refreshMyReviews } = useLibrary();
  const { isFollowing, toggleFollow } = useFollow();
  const game = getGame(id);
  const { shareReview } = useShareReview();

  const [tab, setTab] = useState<CommentTab>("all");
  const screenLayout = useLayout();
  const wide = screenLayout !== "phone";
  // Abas extras do site (Notas e Sinopse); null = mostrando os comentários
  const [infoTab, setInfoTab] = useState<"notes" | "synopsis" | null>(null);
  const [sort, setSort] = useState<Sort>("recent");
  const [lists, setLists] = useState<Record<CommentTab, ListState>>({ all: EMPTY_LIST, friends: EMPTY_LIST });
  const [statsReviews, setStatsReviews] = useState<Review[]>([]);
  // Todas as notas do jogo (null = API antiga sem a rota: a média usa statsReviews)
  const [ratings, setRatings] = useState<Rated[] | null>(null);
  const [friendsSummary, setFriendsSummary] = useState<ApiGameFriendsSummary | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [menuTarget, setMenuTarget] = useState<Review | null>(null);
  const [reportedIds, setReportedIds] = useState<string[]>([]);
  const [reportTarget, setReportTarget] = useState<Review | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const listRef = useRef<FlatList<Row>>(null);
  const offsets = useRef<Record<CommentTab, number>>({ all: 0, friends: 0 });
  const currentOffset = useRef(0);
  const headerHeight = useRef(0);
  const pendingScroll = useRef<number | null>(null);
  // Cada carga leva um número; respostas de cargas antigas (troca de filtro) são ignoradas
  const generation = useRef<Record<CommentTab, number>>({ all: 0, friends: 0 });

  const patchList = (which: CommentTab, change: Partial<ListState>) =>
    setLists((prev) => ({ ...prev, [which]: { ...prev[which], ...change } }));

  const loadPage = useCallback(
    async (which: CommentTab, reset: boolean, current: ListState, order: Sort) => {
      if (!reset && (current.loading || !current.hasMore)) return;
      const gen = ++generation.current[which];
      const skip = reset ? 0 : current.items.length;
      patchList(which, { loading: true, error: null, ...(reset ? { items: [], hasMore: true } : {}) });
      const query =
        which === "friends"
          ? `sort=recent&friends_only=true`
          : `sort=${order}`;
      try {
        const data = await api.get<ApiReview[]>(
          `/api/v1/reviews/game/${id}?limit=${PAGE_SIZE}&skip=${skip}&${query}`
        );
        if (gen !== generation.current[which]) return;
        const fresh = data.map(mapApiReview);
        setLists((prev) => {
          const base = reset ? [] : prev[which].items;
          const known = new Set(base.map((r) => r.id));
          return {
            ...prev,
            [which]: {
              items: [...base, ...fresh.filter((r) => !known.has(r.id))],
              loading: false,
              loaded: true,
              hasMore: data.length === PAGE_SIZE,
              error: null,
            },
          };
        });
      } catch (e: any) {
        if (gen !== generation.current[which]) return;
        patchList(which, { loading: false, loaded: true, error: e?.message ?? "Erro ao carregar comentários" });
      }
    },
    [id]
  );

  const loadStats = useCallback(async () => {
    try {
      const [data, reported, allRatings] = await Promise.all([
        api.get<ApiReview[]>(`/api/v1/reviews/game/${id}?limit=${STATS_LIMIT}`),
        api.get<string[]>(`/api/v1/reviews/game/${id}/my-reports`).catch(() => [] as string[]),
        api.get<ApiGameRating[]>(`/api/v1/reviews/game/${id}/ratings`).catch(() => null),
      ]);
      setStatsReviews(data.map(mapApiReview));
      setReportedIds(reported);
      // mesma conversão do mapApiReview: escala 1–10 da API → 1–5 estrelas
      setRatings(allRatings?.map((r) => ({ rating: Math.max(1, Math.round(r.rating / 2)), isExpert: r.is_expert })) ?? null);
    } catch {
      // o resumo fica sem nota; a lista mostra o erro dela
    }
  }, [id]);

  const loadFriendsSummary = useCallback(async () => {
    try {
      setFriendsSummary(await api.get<ApiGameFriendsSummary>(`/api/v1/games/${id}/friends`));
    } catch {
      setFriendsSummary(null);
    }
  }, [id]);

  useEffect(() => {
    loadStats();
    loadFriendsSummary();
    loadPage("all", true, EMPTY_LIST, "recent");
  }, [loadStats, loadFriendsSummary, loadPage]);

  // Recarrega a conta ao abrir a tela: se foi silenciado, a barra de comentar some
  useFocusEffect(
    useCallback(() => {
      refreshMe().catch(() => {});
    }, [refreshMe])
  );

  const myReview = myReviewFor(id) ?? statsReviews.find((r) => r.userId === user?.id);

  const stats: RatingStats = useMemo(() => {
    const all: Rated[] = ratings ?? statsReviews;
    const users = all.filter((r) => !r.isExpert);
    const experts = all.filter((r) => r.isExpert);
    return {
      userAverage: average(users),
      userCount: users.length,
      expertAverage: average(experts),
      expertCount: experts.length,
      breakdown: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: all.filter((r) => r.rating === stars).length })),
      total: all.length,
    };
  }, [ratings, statsReviews]);
  // Análise em destaque no celular: a de especialista (com texto) mais curtida
  const expertReview = useMemo(
    () =>
      statsReviews
        .filter((r) => r.isExpert && !!r.body && r.userId !== user?.id)
        .sort((a, b) => b.likeCount - a.likeCount)[0] ?? null,
    [statsReviews, user?.id]
  );
  const headline = stats.userAverage ?? stats.expertAverage;
  const friendIds = useMemo(() => new Set(lists.friends.items.map((r) => r.userId)), [lists.friends.items]);

  // ── Abas e filtros ──────────────────────────────────────
  const changeTab = (next: CommentTab) => {
    if (next === tab) return;
    offsets.current[tab] = currentOffset.current;
    // se a lista já passou do topo, a outra aba abre com as abas ainda fixas no alto
    const pinned = Math.min(currentOffset.current, headerHeight.current);
    pendingScroll.current = Math.max(offsets.current[next], pinned);
    setTab(next);
    if (!lists[next].loaded) loadPage(next, true, lists[next], sort);
  };

  const changeGameTab = (next: GameTab) => {
    if (next === "notes" || next === "synopsis") {
      setInfoTab(next);
      return;
    }
    setInfoTab(null);
    changeTab(next);
  };

  // tocar no status já selecionado remove o jogo da lista
  const toggleStatus = (s: LibraryStatus) => {
    if (!game) return;
    setStatusError(null);
    setStatus(game.id, statuses[game.id] === s ? null : s).catch((e) =>
      setStatusError(e.message ?? "Não foi possível atualizar sua lista.")
    );
  };

  const changeSort = (next: Sort) => {
    if (next === sort) return;
    setSort(next);
    loadPage("all", true, lists.all, next);
  };

  // ── Curtir ("útil") com resposta imediata ──────────────
  const updateReview = (reviewId: string, change: (r: Review) => Review) =>
    setLists((prev) => ({
      all: { ...prev.all, items: prev.all.items.map((r) => (r.id === reviewId ? change(r) : r)) },
      friends: { ...prev.friends, items: prev.friends.items.map((r) => (r.id === reviewId ? change(r) : r)) },
    }));

  const toggleLike = async (review: Review) => {
    const liked = !review.likedByMe;
    const flip = (r: Review): Review => ({ ...r, likedByMe: liked, likeCount: Math.max(0, r.likeCount + (liked ? 1 : -1)) });
    updateReview(review.id, flip);
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      if (liked) await api.post(`/api/v1/reviews/${review.id}/like`, {});
      else await api.delete(`/api/v1/reviews/${review.id}/like`);
    } catch (e: any) {
      updateReview(review.id, () => review);
      setNotice(actionErrorMessage(e, "Não foi possível registrar sua curtida.", refreshMe));
    }
  };

  // ── Escrever / editar / excluir / denunciar ────────────
  const openComposer = () => {
    if (isExpert) router.push(`/especialista/nova-analise?jogoId=${id}`);
    else setSheetOpen(true);
  };

  const onSaved = (saved: ApiReview) => {
    const review = mapApiReview(saved);
    // entra no topo da lista na hora, já com o spoiler aplicado
    setLists((prev) => ({
      ...prev,
      all: { ...prev.all, items: [review, ...prev.all.items.filter((r) => r.id !== review.id)] },
      friends: { ...prev.friends, items: prev.friends.items.map((r) => (r.id === review.id ? review : r)) },
    }));
    setNotice(null);
    pendingScroll.current = 0;
    if (tab !== "all") setTab("all");
    loadStats();
  };

  const deleteReview = (review: Review) =>
    confirmAction(review.userId === user?.id ? "Excluir seu comentário?" : `Excluir o comentário de ${review.author}?`, async () => {
      try {
        await api.delete(`/api/v1/reviews/${review.id}`);
        setLists((prev) => ({
          all: { ...prev.all, items: prev.all.items.filter((r) => r.id !== review.id) },
          friends: { ...prev.friends, items: prev.friends.items.filter((r) => r.id !== review.id) },
        }));
        await Promise.all([loadStats(), refreshMyReviews()]);
      } catch (e: any) {
        setNotice(actionErrorMessage(e, "Não foi possível excluir o comentário.", refreshMe));
      }
    });

  const submitReport = async (reason: ReportReason) => {
    if (!reportTarget) return;
    setReporting(true);
    setReportError(null);
    try {
      await api.post(`/api/v1/reviews/${reportTarget.id}/report`, { reason });
      setReportedIds((prev) => [...prev, reportTarget.id]);
      setReportTarget(null);
      setNotice("Denúncia enviada");
    } catch (e: any) {
      setReportError(actionErrorMessage(e, "Não foi possível enviar a denúncia.", refreshMe));
    } finally {
      setReporting(false);
    }
  };

  const menuOptions = (review: Review): CommentMenuOption[] => {
    if (isMuted) return [];
    const mine = review.userId === user?.id;
    const options: CommentMenuOption[] = [];
    // TEXTOS EDITÁVEIS — ações do menu "⋯"
    if (mine) options.push({ label: "Editar", icon: "create-outline", onPress: openComposer });
    if (!mine && !reportedIds.includes(review.id))
      options.push({
        label: "Denunciar",
        icon: "flag-outline",
        onPress: () => {
          setReportError(null);
          setReportTarget(review);
        },
      });
    if (mine || canModerate) options.push({ label: "Excluir", icon: "trash-outline", danger: true, onPress: () => deleteReview(review) });
    return options;
  };

  const inviteFriends = () =>
    Share.share({ message: `Vem comentar ${game?.title ?? "este jogo"} comigo no GameStar!` }).catch(() => {});

  // ── Linhas da lista ────────────────────────────────────
  const current = lists[tab];
  const rows: Row[] = useMemo(() => {
    const out: Row[] = [{ kind: "tabs" }];
    if (wide && infoTab) return [...out, { kind: "info", show: infoTab }];
    if (tab === "all" || wide) out.push({ kind: "sorts" });
    if (wide) {
      for (let i = 0; i < current.items.length; i += 2) out.push({ kind: "pair", reviews: current.items.slice(i, i + 2) });
    } else current.items.forEach((review) => out.push({ kind: "review", review }));
    if (current.loading && current.items.length === 0) [0, 1, 2].forEach((index) => out.push({ kind: "skeleton", index }));
    else if (current.error && current.items.length === 0) out.push({ kind: "error", message: current.error });
    else if (current.loaded && current.items.length === 0) out.push({ kind: "empty" });
    if (current.items.length > 0 && (current.loading || (tab === "friends" && !current.hasMore))) out.push({ kind: "more" });
    return out;
  }, [tab, current, wide, infoTab]);

  // Restaura a rolagem da aba depois que a lista dela foi desenhada
  useEffect(() => {
    if (pendingScroll.current === null) return;
    const offset = pendingScroll.current;
    pendingScroll.current = null;
    requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset, animated: false }));
  }, [tab, rows.length]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    currentOffset.current = e.nativeEvent.contentOffset.y;
  };

  if (!game) {
    return (
      <Screen>
        <View style={styles.center}>
          {gamesLoading ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Text style={{ color: colors.textPrimary }}>Jogo não encontrado.</Text>
          )}
        </View>
        <BottomTabs />
      </Screen>
    );
  }

  const header = wide ? (
    <View onLayout={(e) => (headerHeight.current = e.nativeEvent.layout.height)}>
      <GameHeroHeader
        game={game}
        headline={headline}
        friends={friendsSummary}
        status={statuses[game.id]}
        showStatus={!isExpert}
        statusError={statusError}
        onSetStatus={toggleStatus}
        compact={screenLayout === "tablet"}
      />
    </View>
  ) : (
    <View onLayout={(e) => (headerHeight.current = e.nativeEvent.layout.height)}>
      <GameBanner
        title={game.title}
        meta={[game.category || game.genre.split(",")[0]?.trim(), game.developer, game.year].filter(Boolean).join(" · ")}
        coverUrl={game.image?.uri ?? null}
        onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      />

      <View style={styles.summary}>
        <View style={styles.summaryLeft}>
          {headline !== null ? (
            <>
              <StarRating rating={headline} size={14} />
              <Text style={[styles.score, { color: colors.textPrimary }]}>{headline.toFixed(1).replace(".", ",")}</Text>
            </>
          ) : (
            // TEXTO EDITÁVEL
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Sem notas</Text>
          )}
          <Text style={{ color: colors.textSecondary, fontSize: 13 }} maxFontSizeMultiplier={1.3}>
            · {stats.total >= STATS_LIMIT ? `${STATS_LIMIT}+ comentários` : plural(stats.total, "comentário", "comentários")}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setDetailsOpen(true)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Detalhes do jogo"
        >
          {/* TEXTO EDITÁVEL */}
          <Text style={{ color: colors.accent, fontSize: 14, fontWeight: "700" }} maxFontSizeMultiplier={1.3}>
            Detalhes ›
          </Text>
        </TouchableOpacity>
      </View>

      {/* STATUS NA LISTA (jogando, completo...): só para conta normal */}
      {!isExpert && (
        <View>
          {/* TEXTO EDITÁVEL */}
          <Text style={[styles.caption, { color: colors.textSecondary }]}>Na minha lista</Text>
          <FilterPills
            options={STATUS_OPTIONS}
            selected={statuses[game.id]}
            sidePadding={16}
            onSelect={toggleStatus}
          />
          {statusError && <Text style={[styles.inlineError, { color: colors.danger }]}>{statusError}</Text>}
        </View>
      )}

      {/* AMIGOS QUE JOGARAM e ANÁLISE DE ESPECIALISTA — somem quando não há */}
      {friendsSummary && friendsSummary.friend_count > 0 && (
        <FriendsSummaryCard summary={friendsSummary} onPress={() => setFriendsOpen(true)} />
      )}
      {expertReview && (
        <ExpertReviewCard review={expertReview} onOpenProfile={() => router.push(`/perfil-publico/${expertReview.userId}`)} />
      )}
    </View>
  );

  // No site em tela larga, cada linha fica centralizada (a arte do topo ocupa a largura toda)
  const renderRow = ({ item }: { item: Row }) => {
    const content = renderRowContent(item);
    return wide ? <View style={styles.wideRow}>{content}</View> : content;
  };

  const composer = isMuted ? (
    // TEXTO EDITÁVEL
    <Tag label="Sua conta está silenciada" tone="warn" />
  ) : (
    <CommentComposerBar
      avatarUrl={user?.avatarUrl ?? null}
      avatarCrop={user?.avatarCrop}
      name={user?.displayName || user?.username || "Você"}
      // TEXTOS EDITÁVEIS
      label={myReview ? "Editar seu comentário" : isExpert ? "Deixar comentário especialista" : "Escreva um comentário…"}
      onPress={openComposer}
      inline={wide}
    />
  );

  const renderRowContent = (item: Row) => {
    switch (item.kind) {
      case "tabs":
        return (
          <CommentTabs
            active={wide && infoTab ? infoTab : tab}
            friendCount={friendsSummary ? friendsSummary.friend_count : null}
            onChange={changeGameTab}
            wide={wide}
            commentCount={stats.total}
          />
        );
      case "info":
        return <GameInfoPanel game={game} stats={stats} show={item.show} />;
      case "pair":
        return (
          <View style={styles.pair}>
            {item.reviews.map((review) => (
              <View key={review.id} style={styles.pairCell}>
                {renderRowContent({ kind: "review", review })}
              </View>
            ))}
            {item.reviews.length === 1 && <View style={styles.pairCell} />}
          </View>
        );
      case "sorts":
        if (wide)
          return (
            <View style={styles.wideSorts}>
              <View style={styles.pairCell}>{composer}</View>
              <View style={[styles.pairCell, styles.wideSortPills]}>
                {tab === "all" && <FilterPills options={SORT_OPTIONS} selected={sort} sidePadding={0} onSelect={changeSort} />}
              </View>
              {notice && <Text style={[styles.notice, { color: colors.success }]}>{notice}</Text>}
            </View>
          );
        return (
          <View style={{ paddingTop: 10 }}>
            <FilterPills options={SORT_OPTIONS} selected={sort} sidePadding={16} onSelect={changeSort} />
            {notice && <Text style={[styles.notice, { color: colors.success }]}>{notice}</Text>}
          </View>
        );
      case "skeleton":
        return <CommentSkeleton />;
      case "error":
        return (
          <View style={styles.emptyBox}>
            <Text style={{ color: colors.danger, fontSize: 13, textAlign: "center" }}>{item.message}</Text>
            <TouchableOpacity onPress={() => loadPage(tab, true, current, sort)} style={[styles.outline, { borderColor: colors.accent }]}>
              <Text style={{ color: colors.accent, fontWeight: "700" }}>Tentar de novo</Text>
            </TouchableOpacity>
          </View>
        );
      case "empty":
        return <EmptyState />;
      case "more":
        return current.loading ? (
          <ActivityIndicator color={colors.accent} style={{ marginVertical: 12 }} />
        ) : (
          <TouchableOpacity onPress={inviteFriends} style={styles.footerLink} hitSlop={8}>
            {/* TEXTO EDITÁVEL */}
            <Text style={{ color: colors.accent, fontSize: 14, fontWeight: "700" }}>Convidar amigos para comentar</Text>
          </TouchableOpacity>
        );
      case "review": {
        const review = item.review;
        const mine = review.userId === user?.id;
        return (
          <CommentCard
            review={review}
            isMine={mine}
            isFriend={tab === "friends" || friendIds.has(review.userId)}
            following={isFollowing(review.userId)}
            showFollow={review.isExpert && !mine}
            canLike={!mine}
            hasMenu={menuOptions(review).length > 0}
            onOpenProfile={() => router.push(`/perfil-publico/${review.userId}`)}
            onToggleFollow={() => toggleFollow(review.userId).catch((e) => setNotice(e.message ?? "Não foi possível seguir o especialista."))}
            onToggleLike={() => toggleLike(review)}
            onMenu={() => setMenuTarget(review)}
            onShare={
              mine
                ? () => shareReview({ gameTitle: game?.title ?? review.gameTitle ?? "", cover: game?.image?.uri ?? null, rating: review.rating, body: review.body })
                : undefined
            }
          />
        );
      }
    }
  };

  function EmptyState() {
    // TEXTOS EDITÁVEIS — estados vazios das abas
    if (tab === "all")
      return (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Ainda não há comentários. Seja o primeiro a comentar.
          </Text>
        </View>
      );
    const noFriends = friendsSummary?.friends_total === 0;
    return (
      <View style={styles.emptyBox}>
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          {noFriends ? "Você ainda não tem amigos no app." : "Nenhum amigo comentou este jogo ainda."}
        </Text>
        <TouchableOpacity
          onPress={noFriends ? () => router.replace("/amigos") : inviteFriends}
          style={[styles.outline, { borderColor: colors.accent }]}
        >
          <Text style={{ color: colors.accent, fontWeight: "700" }}>{noFriends ? "Encontrar amigos" : "Convidar amigos"}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const keyOf = (row: Row) =>
    row.kind === "review" ? `r-${row.review.id}` : row.kind === "skeleton" ? `s-${row.index}` : row.kind;

  return (
    <Screen webFullWidth={wide}>
      <FlatList
        ref={listRef}
        data={rows}
        keyExtractor={keyOf}
        renderItem={renderRow}
        ListHeaderComponent={header}
        stickyHeaderIndices={[1]}
        onScroll={onScroll}
        scrollEventThrottle={32}
        onEndReached={() => {
          if (current.loaded && !current.error) loadPage(tab, false, current, sort);
        }}
        onEndReachedThreshold={0.6}
        contentContainerStyle={{ paddingBottom: 16 }}
        keyboardShouldPersistTaps="handled"
      />

      {/* No site em tela larga a caixa de comentar fica acima dos comentários */}
      {!wide &&
        (isMuted ? <View style={[styles.mutedBar, { borderColor: colors.cardBorder }]}>{composer}</View> : composer)}
      <BottomTabs />

      <CommentSheet
        visible={sheetOpen}
        gameId={game.id}
        gameTitle={game.title}
        onClose={() => setSheetOpen(false)}
        onSaved={onSaved}
      />
      <GameFriendsSheet
        visible={friendsOpen}
        gameId={game.id}
        onClose={() => setFriendsOpen(false)}
        onOpenProfile={(userId) => {
          setFriendsOpen(false);
          router.push(`/perfil-publico/${userId}`);
        }}
      />
      <GameDetailsSheet visible={detailsOpen} game={game} stats={stats} onClose={() => setDetailsOpen(false)} />
      <CommentMenu visible={menuTarget !== null} options={menuTarget ? menuOptions(menuTarget) : []} onClose={() => setMenuTarget(null)} />
      <ReportModal
        visible={reportTarget !== null}
        submitting={reporting}
        error={reportError}
        onSubmit={submitReport}
        onCancel={() => setReportTarget(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  summary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  summaryLeft: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1, flexWrap: "wrap" },
  score: { fontSize: 14, fontWeight: "800" },
  caption: { fontSize: 11, paddingHorizontal: 16, marginBottom: 4 },
  inlineError: { fontSize: 12, paddingHorizontal: 16, marginBottom: 6 },
  notice: { fontSize: 12, paddingHorizontal: 16, marginBottom: 6 },
  emptyBox: { alignItems: "center", gap: 12, paddingHorizontal: 32, paddingVertical: 28 },
  emptyText: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  outline: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10, minHeight: 44, justifyContent: "center" },
  footerLink: { alignItems: "center", paddingVertical: 14, minHeight: 44 },
  wideRow: { width: "100%", maxWidth: WEB_CONTENT_MAX_WIDTH + 200, alignSelf: "center", paddingHorizontal: 40 },
  // CommentCard tem 16 px de margem dos lados: a linha devolve essa margem para alinhar com a caixa de comentar
  pair: { flexDirection: "row", alignItems: "flex-start", marginHorizontal: -16 },
  pairCell: { flex: 1, minWidth: 0 },
  wideSorts: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 16, paddingTop: 14, paddingBottom: 6 },
  wideSortPills: { alignItems: "flex-end" },
  mutedBar: { paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth },
});
