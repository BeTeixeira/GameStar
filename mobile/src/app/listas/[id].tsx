import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import Screen from "../../components/Screen";
import BackBar from "../../components/BackBar";
import FilterPills from "../../components/FilterPills";
import { ThemeOverride, useAppTheme } from "../../theme/ThemeContext";
import { useGames } from "../../context/GamesContext";
import { ApiError, api } from "../../services/api";
import { Game, LibraryStatus } from "../../types";
import { Layout, useLayout } from "../../utils/useLayout";
import { PROFILE_LISTS } from "../../data/profileLists";

// JOGOS DE <NOME> — rota "/listas/{id}" (perfil público → "Ver lista de jogos").
// Abas Jogando, Zerados, Quero jogar e Não gostei, com a grade de capas; tocar abre o jogo.
// Dados: GET /library/users/{id} (403 quando a pessoa escondeu as listas).
// Aparece com o tema do dono do perfil (parâmetro "tema").
export default function ListasDoUsuario() {
  const { tema } = useLocalSearchParams<{ tema?: string }>();
  const { theme } = useAppTheme();
  return (
    <ThemeOverride themeId={tema === undefined ? theme.id : tema || null}>
      <ListsView />
    </ThemeOverride>
  );
}

// Capas por linha: 3 no celular; no site em tela larga, mais capas e menores
const COLUMNS = 3;
const columnsFor = (layout: Layout) => (layout === "desktop" ? 7 : layout === "tablet" ? 5 : COLUMNS);

function ListsView() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { id, nome } = useLocalSearchParams<{ id: string; nome?: string }>();
  const { getGame } = useGames();
  const [entries, setEntries] = useState<{ game_id: string; status: LibraryStatus }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<LibraryStatus>("playing");
  const columns = columnsFor(useLayout());

  useEffect(() => {
    if (!id) return;
    api
      .get<{ game_id: string; status: LibraryStatus }[]>(`/api/v1/library/users/${id}`)
      .then((list) => {
        setEntries(list);
        // abre na primeira aba que tem jogos
        const first = PROFILE_LISTS.find((l) => list.some((e) => e.status === l.status));
        if (first) setTab(first.status);
      })
      .catch((e) =>
        // TEXTO EDITÁVEL
        setError(e instanceof ApiError && e.status === 403 ? "Esta pessoa escondeu as listas." : "Não foi possível carregar as listas.")
      );
  }, [id]);

  const counts = useMemo(() => {
    const map = new Map<LibraryStatus, number>();
    for (const e of entries ?? []) map.set(e.status, (map.get(e.status) ?? 0) + 1);
    return map;
  }, [entries]);

  const games: (Game | null)[] = useMemo(() => {
    const list = (entries ?? []).filter((e) => e.status === tab).map((e) => getGame(e.game_id)).filter((g): g is Game => !!g);
    // completa a última linha para as capas manterem a largura
    const pad = (columns - (list.length % columns)) % columns;
    return [...list, ...Array<null>(pad).fill(null)];
  }, [entries, tab, getGame, columns]);

  const options = PROFILE_LISTS.map((l) => ({ value: l.status, label: `${l.tab} (${counts.get(l.status) ?? 0})` }));

  return (
    <Screen>
      {/* TEXTO EDITÁVEL */}
      <BackBar title={nome ? `Jogos de ${nome}` : "Lista de jogos"} fallback={`/perfil-publico/${id}`} />
      {error ? (
        <View style={styles.center}>
          <Ionicons name="lock-closed-outline" size={24} color={colors.textSecondary} />
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{error}</Text>
        </View>
      ) : !entries ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
      ) : (
        <View style={styles.content}>
          <FilterPills<LibraryStatus> options={options} selected={tab} onSelect={setTab} />
          <FlatList
            data={games}
            key={columns}
            numColumns={columns}
            keyExtractor={(game, index) => game?.id ?? `empty-${index}`}
            columnWrapperStyle={styles.column}
            contentContainerStyle={styles.grid}
            ListEmptyComponent={
              // TEXTO EDITÁVEL
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Nenhum jogo nesta lista.</Text>
            }
            renderItem={({ item }) =>
              item ? (
                <TouchableOpacity style={styles.cell} onPress={() => router.push(`/jogo/${item.id}`)} activeOpacity={0.85}>
                  <View style={[styles.cover, { backgroundColor: colors.inputBackground, borderColor: colors.cardBorder }]}>
                    {item.image ? (
                      <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" />
                    ) : (
                      <Ionicons name="game-controller-outline" size={22} color={colors.textSecondary} />
                    )}
                  </View>
                  <Text numberOfLines={2} style={[styles.title, { color: colors.textPrimary }]}>
                    {item.title}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.cell} />
              )
            }
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: 14, paddingTop: 10 },
  grid: { paddingTop: 12, paddingBottom: 24 },
  column: { gap: 10, marginBottom: 14 },
  cell: { flex: 1 },
  cover: { aspectRatio: 2 / 3, borderRadius: 10, borderWidth: 1, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  title: { fontSize: 11, fontWeight: "600", marginTop: 5, lineHeight: 14 },
  center: { alignItems: "center", gap: 8, marginTop: 40 },
});
