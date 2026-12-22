import React, { useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { View, Text, FlatList, ActivityIndicator, RefreshControl, TouchableOpacity, StyleSheet } from "react-native";
import { useLocalSearchParams, usePathname, useRouter } from "expo-router";
import Screen from "./Screen";
import { useAppTheme } from "../theme/ThemeContext";
import { useGames } from "../context/GamesContext";
import { Game } from "../types";
import TopBar from "./TopBar";
import GameCard from "./GameCard";
import GameGridCard from "./GameGridCard";
import { CatalogLayout, loadCatalogLayout, saveCatalogLayout } from "../services/preferences";
import SearchBar from "./SearchBar";
import { searchGames } from "../utils/gameSearch";
import FilterPills from "./FilterPills";
import { matchesPlatforms, PLATFORM_GROUPS, platformName } from "../data/plataformas";
import BottomTabs from "./BottomTabs";
import { useLibrary } from "../context/LibraryContext";
import { gameGenres } from "../utils/gameGenres";
import { useLayout } from "../utils/useLayout";
import CatalogVitrine from "./CatalogVitrine";

type ExpertFilter = "todos" | "nao_analisados";


// TEXTO EDITÁVEL — filtros do catálogo do especialista
const EXPERT_FILTERS: { value: ExpertFilter; label: string }[] = [
  { value: "todos", label: "TODOS" },
  { value: "nao_analisados", label: "NÃO ANALISADOS" },
];

// Filtro escolhido na tela Categorias (src/app/categorias.tsx), que volta para cá com
// ?categoria=Tiro&estilos=FPS...,TPS... (estilos vazio = todos os jogos da categoria)
export function matchesCategory(g: Game, category: string, styles: string[]): boolean {
  return g.category === category && (styles.length === 0 || g.styles.some((s) => styles.includes(s)));
}

// Catálogo — jogos vindos da API, com busca por título, desenvolvedora ou gênero.
// Usado na tela inicial (conta normal) e na aba Catálogo do especialista (expert),
// que mostra o selo "Analisado" e o filtro "Não analisados" em vez de recomendações.
export default function CatalogScreen({ expert = false }: { expert?: boolean }) {
  const { colors } = useAppTheme();
  const router = useRouter();
  const pathname = usePathname();
  const params = useLocalSearchParams<{
    categoria?: string;
    estilos?: string;
    plataforma?: string;
    plataformas?: string;
    busca?: string; // busca do cabeçalho do site (WebHeader)
  }>();
  const category = params.categoria ?? "";
  const categoryStyles = useMemo(() => (params.estilos ? params.estilos.split(",").filter(Boolean) : []), [params.estilos]);
  // Filtro de plataformas, também escolhido na tela Categorias: ?plataforma=console&plataformas=xbox,switch
  const platformGroup = params.plataforma ?? "";
  const platforms = useMemo(() => (params.plataformas ? params.plataformas.split(",").filter(Boolean) : []), [params.plataformas]);
  const { games, isLoading, error, refresh } = useGames();
  const { myReviewFor } = useLibrary();
  // No site em tela larga, a busca fica no cabeçalho (WebHeader) e chega por ?busca=
  const screenLayout = useLayout();
  const wide = screenLayout !== "phone";
  const [localQuery, setQuery] = useState("");
  const query = wide ? (params.busca ?? "") : localQuery;
  const [filter, setFilter] = useState<ExpertFilter>("todos");
  // Modo de exibição: lista (padrão) ou grade com capas, duas por linha
  const [layout, setLayout] = useState<CatalogLayout>("list");
  // No site em tela larga a lista é sempre em grade, com mais capas por linha
  const isGrid = wide || layout === "grid";
  const columns = !wide ? 2 : screenLayout === "desktop" ? 6 : 4;

  useEffect(() => {
    loadCatalogLayout().then(setLayout);
  }, []);

  const toggleLayout = () => {
    const next: CatalogLayout = isGrid ? "list" : "grid";
    setLayout(next);
    saveCatalogLayout(next);
  };

  const filteredGames = useMemo(() => {
    let base = expert && filter === "nao_analisados" ? games.filter((g) => !myReviewFor(g.id)) : games;
    if (category) base = base.filter((g) => matchesCategory(g, category, categoryStyles));
    if (platformGroup) base = base.filter((g) => matchesPlatforms(g.platforms, platformGroup, platforms));
    // sigla, palavras fora de ordem, sem acento e erro de digitação (src/utils/gameSearch.ts)
    return searchGames(base, query);
  }, [games, query, expert, filter, myReviewFor, category, categoryStyles, platformGroup, platforms]);

  const openCategories = () => router.push({ pathname: "/categorias", params: { origem: pathname } });
  const clearCategory = () => router.setParams({ categoria: undefined, estilos: undefined });
  const clearPlatform = () => router.setParams({ plataforma: undefined, plataformas: undefined });
  // Ex.: "Console", "Console · Xbox" ou "Console · 2 plataformas"
  const platformGroupName = PLATFORM_GROUPS.find((g) => g.code === platformGroup)?.name ?? "";
  const platformLabel = !platformGroup
    ? ""
    : platforms.length === 0
      ? platformGroupName
      : `${platformGroupName} · ${platforms.length === 1 ? platformName(platforms[0]) : `${platforms.length} plataformas`}`;
  // Ex.: "Tiro", "Tiro · FPS (First-Person Shooter)" ou "Tiro · 2 estilos"
  const categoryLabel = !category
    ? ""
    : categoryStyles.length === 0
      ? category
      : `${category} · ${categoryStyles.length === 1 ? categoryStyles[0] : `${categoryStyles.length} estilos`}`;

  // Na grade, um número ímpar de jogos deixaria o último card com a largura toda:
  // um espaço vazio (null) completa a última linha
  const missing = isGrid ? (columns - (filteredGames.length % columns)) % columns : 0;
  const listData: (Game | null)[] = missing ? [...filteredGames, ...Array<null>(missing).fill(null)] : filteredGames;

  const subtitle = (g: Game) => {
    const kind = g.category ? [g.category, g.styles[0]].filter(Boolean).join(", ") : gameGenres(g).slice(0, 2).join(", ");
    return [kind, g.year].filter(Boolean).join(" · ") || g.developer;
  };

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
        {query
          ? `Nenhum jogo encontrado para "${query}".`
          : category || platformGroup
            ? "Nenhum jogo com esse filtro."
            : "Nenhum jogo cadastrado ainda."}
      </Text>
    );
  };

  // SITE EM TELA LARGA, sem busca nem filtro: a vitrine (destaque + prateleiras)
  if (wide && !expert && !query && !category && !platformGroup) {
    return (
      <Screen webFullWidth>
        <CatalogVitrine
          layout={screenLayout}
          // "Ver tudo": abre o catálogo filtrado pela categoria (ou busca pelo gênero)
          onSeeAll={(shelf) =>
            router.setParams(shelf.category ? { categoria: shelf.category } : { busca: shelf.genre ?? undefined })
          }
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar />

      <View style={styles.content}>
        <View style={styles.searchRow}>
          {/* TEXTO EDITÁVEL — placeholder do campo de busca (no site largo, a busca fica no cabeçalho) */}
          {!wide && <SearchBar value={query} onChangeText={setQuery} placeholder="Buscar jogos..." style={styles.search} />}
          {/* CATEGORIAS — abre src/app/categorias.tsx, que volta com o filtro escolhido */}
          <TouchableOpacity
            onPress={openCategories}
            style={[styles.categoriesButton, { backgroundColor: colors.accent }]}
            accessibilityRole="button"
            accessibilityLabel="Escolher categoria"
          >
            <Ionicons name="grid-outline" size={14} color={colors.onAccent} />
            {/* TEXTO EDITÁVEL */}
            <Text maxFontSizeMultiplier={1.3} style={[styles.categoriesText, { color: colors.onAccent }]}>
              Categorias
            </Text>
          </TouchableOpacity>
        </View>

        {expert && <FilterPills<ExpertFilter> options={EXPERT_FILTERS} selected={filter} onSelect={setFilter} />}

        {/* FILTROS ATIVOS — plataforma e categoria escolhidas na tela Categorias; o X tira cada um */}
        {(!!platformGroup || !!category) && (
          <View style={styles.activeRow}>
            {!!platformGroup && (
              <TouchableOpacity
                onPress={clearPlatform}
                style={[styles.activeFilter, { borderColor: colors.accent }]}
                accessibilityRole="button"
                accessibilityLabel={`Tirar o filtro ${platformLabel}`}
              >
                <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[styles.activeFilterText, { color: colors.accent }]}>
                  {platformLabel}
                </Text>
                <Ionicons name="close" size={14} color={colors.accent} />
              </TouchableOpacity>
            )}
            {!!category && (
              <TouchableOpacity
                onPress={clearCategory}
                style={[styles.activeFilter, { borderColor: colors.accent }]}
                accessibilityRole="button"
                accessibilityLabel={`Tirar o filtro ${categoryLabel}`}
              >
                <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[styles.activeFilterText, { color: colors.accent }]}>
                  {categoryLabel}
                </Text>
                <Ionicons name="close" size={14} color={colors.accent} />
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.titleRow}>
          {/* TEXTO EDITÁVEL — título da lista */}
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {query ? "Resultados da busca" : category || platformGroup ? `${filteredGames.length} ${filteredGames.length === 1 ? "jogo" : "jogos"}` : expert ? "Catálogo" : "Jogos recomendados"}
          </Text>
          {/* MODO DE EXIBIÇÃO — alterna entre lista e grade (a escolha fica salva no aparelho) */}
          {!wide && (
          <TouchableOpacity
            onPress={toggleLayout}
            hitSlop={10}
            style={[styles.layoutToggle, { borderColor: isGrid ? colors.accent : colors.cardBorder }]}
            accessibilityLabel={isGrid ? "Mostrar em lista" : "Mostrar em grade"}
          >
            <Ionicons name={isGrid ? "grid" : "grid-outline"} size={14} color={isGrid ? colors.accent : colors.textSecondary} />
            <Text style={{ fontSize: 11, color: isGrid ? colors.accent : colors.textSecondary }}>Grade</Text>
          </TouchableOpacity>
          )}
        </View>

        <FlatList
          // numColumns não muda em uma FlatList já montada: a key força remontar
          key={`${layout}-${columns}`}
          numColumns={isGrid ? columns : 1}
          columnWrapperStyle={isGrid ? styles.gridRow : undefined}
          data={listData}
          keyExtractor={(item, index) => item?.id ?? `grid-spacer-${index}`}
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
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  search: { flex: 1, marginBottom: 0 },
  categoriesButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  categoriesText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600", paddingVertical: 1 },
  activeRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 10 },
  activeFilter: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
    maxWidth: "100%",
  },
  activeFilterText: { fontSize: 12, fontWeight: "600", paddingVertical: 1, flexShrink: 1 },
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
