import React, { useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { View, Text, FlatList, ActivityIndicator, RefreshControl, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import Screen from "./Screen";
import { useAppTheme } from "../theme/ThemeContext";
import { useGames } from "../context/GamesContext";
import { Game } from "../types";
import TopBar from "./TopBar";
import GameCard from "./GameCard";
import GameGridCard from "./GameGridCard";
import { CatalogLayout, loadCatalogLayout, saveCatalogLayout } from "../services/preferences";
import SearchBar from "./SearchBar";
import FilterPills from "./FilterPills";
import BottomTabs from "./BottomTabs";
import { useLibrary } from "../context/LibraryContext";

type ExpertFilter = "todos" | "nao_analisados";

const ALL_GENRES = "__todos__";

// Gêneros da Steam ficam juntos no campo genre ("Ação, Aventura, RPG")
export function gameGenres(g: Game): string[] {
  return g.genre
    .split(/[,/]/)
    .map((x) => x.trim())
    .filter(Boolean);
}

// TEXTO EDITÁVEL — filtros do catálogo do especialista
const EXPERT_FILTERS: { value: ExpertFilter; label: string }[] = [
  { value: "todos", label: "TODOS" },
  { value: "nao_analisados", label: "NÃO ANALISADOS" },
];

// Catálogo — jogos vindos da API, com busca por título, desenvolvedora ou gênero.
// Usado na tela inicial (conta normal) e na aba Catálogo do especialista (expert),
// que mostra o selo "Analisado" e o filtro "Não analisados" em vez de recomendações.
export default function CatalogScreen({ expert = false }: { expert?: boolean }) {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { games, isLoading, error, refresh } = useGames();
  const { myReviewFor } = useLibrary();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ExpertFilter>("todos");
  const [genre, setGenre] = useState<string>(ALL_GENRES);
  // Modo de exibição: lista (padrão) ou grade com capas, duas por linha
  const [layout, setLayout] = useState<CatalogLayout>("list");
  const isGrid = layout === "grid";

  useEffect(() => {
    loadCatalogLayout().then(setLayout);
  }, []);

  const toggleLayout = () => {
    const next: CatalogLayout = isGrid ? "list" : "grid";
    setLayout(next);
    saveCatalogLayout(next);
  };

  // Categorias do catálogo, das mais comuns para as menos comuns
  const genreOptions = useMemo(() => {
    const count = new Map<string, number>();
    for (const g of games) for (const x of gameGenres(g)) count.set(x, (count.get(x) ?? 0) + 1);
    const sorted = [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return [
      { value: ALL_GENRES, label: "TODOS" },
      ...sorted.map(([name]) => ({ value: name, label: name.toUpperCase() })),
    ];
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    let base = expert && filter === "nao_analisados" ? games.filter((g) => !myReviewFor(g.id)) : games;
    if (genre !== ALL_GENRES) base = base.filter((g) => gameGenres(g).includes(genre));
    if (!q) return base;
    return base.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.developer.toLowerCase().includes(q) ||
        g.genre.toLowerCase().includes(q)
    );
  }, [games, query, expert, filter, myReviewFor, genre]);

  // Na grade, um número ímpar de jogos deixaria o último card com a largura toda:
  // um espaço vazio (null) completa a última linha
  const listData: (Game | null)[] =
    isGrid && filteredGames.length % 2 === 1 ? [...filteredGames, null] : filteredGames;

  const subtitle = (g: Game) => [gameGenres(g).slice(0, 2).join(", "), g.year].filter(Boolean).join(" · ") || g.developer;

  const renderEmpty = () => {
    if (isLoading) return <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />;
    if (error)
      return (
        <View style={styles.empty}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{error}</Text>
          <TouchableOpacity onPress={refresh} style={[styles.retry, { borderColor: colors.accent }]}>
            <Text style={{ color: colors.accent, fontSize: 12 }}>Tentar de novo</Text>
          </TouchableOpacity>
        </View>
      );
    return (
      <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
        {query ? `Nenhum jogo encontrado para "${query}".` : "Nenhum jogo cadastrado ainda."}
      </Text>
    );
  };

  return (
    <Screen>
      <TopBar />

      <View style={styles.content}>
        {/* TEXTO EDITÁVEL — placeholder do campo de busca */}
        <SearchBar value={query} onChangeText={setQuery} placeholder="Buscar jogos..." />

        {expert && <FilterPills<ExpertFilter> options={EXPERT_FILTERS} selected={filter} onSelect={setFilter} />}

        {genreOptions.length > 1 && <FilterPills<string> options={genreOptions} selected={genre} onSelect={setGenre} />}

        <View style={styles.titleRow}>
          {/* TEXTO EDITÁVEL — título da lista */}
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {query ? "Resultados da busca" : genre !== ALL_GENRES ? genre : expert ? "Catálogo" : "Jogos recomendados"}
          </Text>
          {/* MODO DE EXIBIÇÃO — alterna entre lista e grade (a escolha fica salva no aparelho) */}
          <TouchableOpacity
            onPress={toggleLayout}
            hitSlop={10}
            style={[styles.layoutToggle, { borderColor: isGrid ? colors.accent : colors.cardBorder }]}
            accessibilityLabel={isGrid ? "Mostrar em lista" : "Mostrar em grade"}
          >
            <Ionicons name={isGrid ? "grid" : "grid-outline"} size={14} color={isGrid ? colors.accent : colors.textSecondary} />
            <Text style={{ fontSize: 11, color: isGrid ? colors.accent : colors.textSecondary }}>Grade</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          // numColumns não muda em uma FlatList já montada: a key força remontar
          key={layout}
          numColumns={isGrid ? 2 : 1}
          columnWrapperStyle={isGrid ? styles.gridRow : undefined}
          data={listData}
          keyExtractor={(item) => item?.id ?? "grid-spacer"}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            <RefreshControl refreshing={isLoading && games.length > 0} onRefresh={refresh} tintColor={colors.accent} />
          }
          ListEmptyComponent={renderEmpty}
          renderItem={({ item }) => {
            if (!item) return <View style={{ flex: 1 }} />;
            const mine = expert ? myReviewFor(item.id) : undefined;
            if (isGrid)
              return (
                <GameGridCard
                  game={item}
                  rating={mine?.rating}
                  badge={mine ? "Analisado" : undefined}
                  onPress={() => router.push(`/jogo/${item.id}`)}
                />
              );
            return (
            <GameCard
              game={item}
              subtitle={subtitle(item)}
              rating={mine?.rating}
              badge={mine ? "Analisado" : undefined}
              // CAMINHO DE NAVEGAÇÃO: leva para app/jogo/[id].tsx passando o id do jogo
              onPress={() => router.push(`/jogo/${item.id}`)}
            />
            );
          }}
        />
      </View>
      <BottomTabs />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, padding: 12 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  sectionTitle: { fontSize: 13, fontWeight: "600", flexShrink: 1 },
  layoutToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  gridRow: { gap: 12 },
  empty: { alignItems: "center", gap: 10, marginTop: 16 },
  emptyText: { fontSize: 12, textAlign: "center", marginTop: 16 },
  retry: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
});
