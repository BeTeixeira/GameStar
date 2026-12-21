import React, { useEffect, useMemo, useState } from "react";
import { View, ScrollView, StyleSheet, ActivityIndicator, Text } from "react-native";
import { useRouter } from "expo-router";
import { useAppTheme } from "../theme/ThemeContext";
import { useGames } from "../context/GamesContext";
import { useLibrary } from "../context/LibraryContext";
import { api } from "../services/api";
import { ApiGameFriendsSummary, Game } from "../types";
import { Layout } from "../utils/useLayout";
import { buildShelves, firstWithStatus, latestRelease, pickSpotlight } from "../utils/vitrine";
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

// ============================================================
// CATÁLOGO DO SITE ("Vitrine") — só no navegador em tela larga, sem busca nem filtro.
//   topo com o fundo estrelado: destaque grande + três cartões menores;
//   embaixo: prateleiras por categoria (9 capas no computador, 5 no tablet).
// No tablet, os três cartões passam para baixo do destaque.
// ============================================================
export default function CatalogVitrine({ layout, onSeeAll }: Props) {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { games, isLoading, error } = useGames();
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
  const spotlight = useMemo(() => pickSpotlight(games, new Date(), listIds ?? []), [games, listIds]);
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
  const shelves = useMemo(() => buildShelves(games, columns), [games, columns]);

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
  const ratingFor = (id: string) => myReviewFor(id)?.rating;

  if (games.length === 0) {
    return (
      <View style={styles.center}>
        {isLoading ? (
          <ActivityIndicator color={colors.accent} />
        ) : (
          <Text style={{ color: colors.textSecondary }}>{error ?? "Nenhum jogo cadastrado ainda."}</Text>
        )}
      </View>
    );
  }

  const heroHeight = desktop ? 250 : 300;

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      {/* TOPO COM O FUNDO ESTRELADO (a mesma imagem do login) */}
      <View style={[styles.top, { borderColor: colors.cardBorder }]}>
        <StarBackground />
        <View style={[styles.inner, desktop ? styles.topRow : styles.topColumn]}>
          {spotlight && (
            <View style={desktop ? styles.heroDesktop : undefined}>
              <HeroSpotlight
                game={spotlight}
                friends={friends}
                inList={!!statuses[spotlight.id]}
                onPlayLater={() => togglePlayLater(spotlight)}
                onOpen={() => open(spotlight.id)}
                height={heroHeight}
              />
            </View>
          )}
          {minis.length > 0 && (
            <View style={desktop ? [styles.minisColumn, { height: heroHeight }] : styles.minisRow}>
              {minis.map((m) => (
                <SpotlightMiniCard key={m.label} label={m.label} game={m.game} onPress={() => open(m.game.id)} />
              ))}
            </View>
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
            onSeeAll={() => onSeeAll(s)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 48 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  top: { overflow: "hidden", borderBottomWidth: 1, paddingVertical: 24 },
  inner: { width: "100%", maxWidth: VITRINE_MAX_WIDTH, alignSelf: "center", paddingHorizontal: 32 },
  topRow: { flexDirection: "row", gap: 20 },
  topColumn: { gap: 14 },
  heroDesktop: { flex: 2.6 },
  minisColumn: { flex: 1, gap: 12 },
  minisRow: { flexDirection: "row", gap: 12, height: 88 },
  shelves: { paddingTop: 24, gap: 28 },
});

