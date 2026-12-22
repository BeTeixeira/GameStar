import React, { useEffect, useMemo, useState } from "react";
import { View, ScrollView, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { useAppTheme } from "../theme/ThemeContext";
import { useGames } from "../context/GamesContext";
import { useLibrary } from "../context/LibraryContext";
import { api } from "../services/api";
import { ApiGameFriendsSummary, Game } from "../types";
import { Layout } from "../utils/useLayout";
import { buildShelves, firstWithStatus, latestRelease, pickSpotlights } from "../utils/vitrine";
import { useFriendsActivity } from "../services/friendsActivity";
import FriendsActivityPanel from "./FriendsActivityPanel";
import CarouselArrow from "./CarouselArrow";
import PageSkeleton from "./PageSkeleton";
import StarBackground from "./StarBackground";
import HeroSpotlight from "./HeroSpotlight";
import SpotlightMiniCard from "./SpotlightMiniCard";
import CategoryShelf from "./CategoryShelf";

type Props = {
  layout: Exclude<Layout, "phone">;
  onSeeAll: (shelf: { category: string | null; genre: string | null }) => void;
};

// Largura máxima da vitrine (um pouco maior que a das outras telas, como nas imagens do guia)
const VITRINE_MAX_WIDTH = 1400;
// Quantos jogos passam no carrossel do destaque e quantos cabem em cada prateleira (rolando)
const SPOTLIGHT_COUNT = 6;
const SHELF_GAMES = 24;

// ============================================================
// CATÁLOGO DO SITE ("Vitrine") — só no navegador em tela larga, sem busca nem filtro.
//   topo com o fundo estrelado: destaque grande em carrossel (setas ‹ ›) + a atividade
//   dos amigos (o que avaliaram ou colocaram na lista, com setas para ver mais);
//   sem amigos/atividade, ficam os cartões "Você está jogando", "Lançamento" e "Na sua lista";
//   embaixo: prateleiras por categoria que rolam para o lado (9 capas visíveis no
//   computador, 5 no tablet), com "+" para colocar o jogo em "Quero jogar".
// No tablet, os cartões passam para baixo do destaque.
// ============================================================
export default function CatalogVitrine({ layout, onSeeAll }: Props) {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { games, isLoading, error, getGame } = useGames();
  const { statuses, setStatus, myReviewFor } = useLibrary();
  const desktop = layout === "desktop";
  const columns = desktop ? 9 : 5;

  // Jogos da lista do usuário (menos "Não gostei") têm preferência no destaque do dia.
  // A lista é lida uma vez só: marcar "Jogar depois" no destaque não troca o jogo da tela.
  const [listIds, setListIds] = useState<string[] | null>(null);
  useEffect(() => {
    if (listIds === null && Object.keys(statuses).length > 0)
      setListIds(Object.keys(statuses).filter((id) => statuses[id] !== "disliked"));
  }, [statuses, listIds]);
  const spotlights = useMemo(() => pickSpotlights(games, new Date(), listIds ?? [], SPOTLIGHT_COUNT), [games, listIds]);
  const [spotIndex, setSpotIndex] = useState(0);
  const spotlight = spotlights[Math.min(spotIndex, spotlights.length - 1)] ?? null;
  const moveSpot = (delta: number) =>
    setSpotIndex((i) => (spotlights.length === 0 ? 0 : (i + delta + spotlights.length) % spotlights.length));

  const knownIds = useMemo(() => new Set(games.map((g) => g.id)), [games]);
  const activity = useFriendsActivity(knownIds);
  const minis = useMemo(() => {
    const used = spotlight ? [spotlight.id] : [];
    const out: { label: string; game: Game }[] = [];
    // TEXTO EDITÁVEL — etiquetas dos cartões menores
    const playing = firstWithStatus(games, statuses, "playing", used);
    if (playing) {
      out.push({ label: "VOCÊ ESTÁ JOGANDO", game: playing });
      used.push(playing.id);
    }
    const latest = latestRelease(games, used);
    if (latest) {
      out.push({ label: "LANÇAMENTO", game: latest });
      used.push(latest.id);
    }
    const later = firstWithStatus(games, statuses, "plan_to_play", used);
    if (later) out.push({ label: "NA SUA LISTA", game: later });
    return out;
  }, [games, statuses, spotlight]);
  const shelves = useMemo(() => buildShelves(games, SHELF_GAMES), [games]);

  // Amigos que jogaram o jogo em destaque (rota que já existe; sem amigos, some)
  const [friends, setFriends] = useState<ApiGameFriendsSummary | null>(null);
  useEffect(() => {
    setFriends(null);
    if (!spotlight) return;
    let alive = true;
    api
      .get<ApiGameFriendsSummary>(`/api/v1/games/${spotlight.id}/friends`)
      .then((r) => alive && setFriends(r))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [spotlight]);

  const open = (id: string) => router.push(`/jogo/${id}`);
  const togglePlayLater = (g: Game) => {
    setStatus(g.id, statuses[g.id] ? null : "plan_to_play").catch(() => {});
  };
  const addPlayLater = (id: string) => {
    if (!statuses[id]) setStatus(id, "plan_to_play").catch(() => {});
  };
  const ratingFor = (id: string) => myReviewFor(id)?.rating;

  if (games.length === 0) {
    return (
      <View style={styles.center}>
        {isLoading ? (
          // Esqueleto da página enquanto os jogos chegam
          <PageSkeleton />
        ) : (
          <Text style={{ color: colors.textSecondary }}>{error ?? "Nenhum jogo cadastrado ainda."}</Text>
        )}
      </View>
    );
  }

  const heroHeight = desktop ? 290 : 300;

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      {/* TOPO COM O FUNDO ESTRELADO (a mesma imagem do login) */}
      <View style={[styles.top, { borderColor: colors.cardBorder }]}>
        <StarBackground />
        <View style={[styles.inner, desktop ? styles.topRow : styles.topColumn]}>
          {spotlight && (
            <View style={desktop ? styles.heroDesktop : undefined}>
              <HeroSpotlight
                key={spotlight.id}
                game={spotlight}
                friends={friends}
                inList={!!statuses[spotlight.id]}
                onPlayLater={() => togglePlayLater(spotlight)}
                onOpen={() => open(spotlight.id)}
                height={heroHeight}
              />
              {/* CARROSSEL DO DESTAQUE: setas nas laterais e bolinhas embaixo */}
              {spotlights.length > 1 && (
                <>
                  <View style={styles.heroArrows}>
                    <CarouselArrow direction="left" size={34} label="Destaque anterior" onPress={() => moveSpot(-1)} />
                    <CarouselArrow direction="right" size={34} label="Próximo destaque" onPress={() => moveSpot(1)} />
                  </View>
                  <View style={styles.dots} pointerEvents="none">
                    {spotlights.map((g, i) => (
                      <View
                        key={g.id}
                        style={[styles.dot, { backgroundColor: g.id === spotlight.id ? colors.accent : "rgba(255,255,255,0.35)" }]}
                      />
                    ))}
                  </View>
                </>
              )}
            </View>
          )}
          {activity === null || activity.length > 0 ? (
            // Atividade dos amigos (esqueleto enquanto carrega)
            <View style={desktop ? styles.minisColumn : undefined}>
              <FriendsActivityPanel
                items={activity}
                getGame={getGame}
                onOpenGame={open}
                vertical={desktop}
                height={heroHeight}
              />
            </View>
          ) : (
            minis.length > 0 && (
              <View style={desktop ? [styles.minisColumn, { height: heroHeight }] : styles.minisRow}>
                {minis.map((m) => (
                  <SpotlightMiniCard key={m.label} label={m.label} game={m.game} onPress={() => open(m.game.id)} />
                ))}
              </View>
            )
          )}
        </View>
      </View>

      {/* PRATELEIRAS POR CATEGORIA */}
      <View style={[styles.inner, styles.shelves]}>
        {shelves.map((s) => (
          <CategoryShelf
            key={s.title}
            title={s.title}
            games={s.games}
            columns={columns}
            statuses={statuses}
            ratingFor={ratingFor}
            onOpenGame={open}
            onAddGame={addPlayLater}
            onSeeAll={() => onSeeAll(s)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 48 },
  center: { flex: 1, alignItems: "stretch", justifyContent: "center" },
  top: { overflow: "hidden", borderBottomWidth: 1, paddingVertical: 24 },
  inner: { width: "100%", maxWidth: VITRINE_MAX_WIDTH, alignSelf: "center", paddingHorizontal: 32 },
  topRow: { flexDirection: "row", gap: 20 },
  topColumn: { gap: 14 },
  heroDesktop: { flex: 2.6 },
  heroArrows: { position: "absolute", right: 16, bottom: 16, flexDirection: "row", gap: 8 },
  dots: { position: "absolute", bottom: 28, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  minisColumn: { flex: 1, gap: 12 },
  minisRow: { flexDirection: "row", gap: 12, height: 88 },
  shelves: { paddingTop: 24, gap: 28 },
});

