import React, { useMemo, useState } from "react";
import { View, Text, FlatList, Pressable, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import Screen from "../components/Screen";
import { useAppTheme } from "../theme/ThemeContext";
import { useGames } from "../context/GamesContext";
import { LibraryStatus, STATUS_LABELS, useLibrary } from "../context/LibraryContext";
import { useAuth } from "../context/AuthContext";
import TopBar from "../components/TopBar";
import BottomTabs from "../components/BottomTabs";
import GameCard from "../components/GameCard";
import FilterPills from "../components/FilterPills";
import ShelfCover from "../components/ShelfCover";
import { useLayout, WebPressState } from "../utils/useLayout";

// Tela "Minha lista" — filtros COMPLETO / JOGANDO / JOGAR DEPOIS /
// AVALIADO / NÃO AVALIADO / NÃO GOSTEI.
//
// - COMPLETO, JOGANDO, JOGAR DEPOIS e NÃO GOSTEI: status escolhido na
//   tela do jogo (salvo na API: /api/v1/library).
// - AVALIADO: jogos em que você deixou comentário/nota (vem da API).
// - NÃO AVALIADO: jogos da sua lista que você ainda não avaliou.
//
// CONTA ESPECIALISTA: sem filtros — mostra só os jogos avaliados.

type Filter = LibraryStatus | "avaliado" | "nao_avaliado";

// TEXTO EDITÁVEL — rótulos dos filtros
const FILTERS: { value: Filter; label: string }[] = [
  { value: "completed", label: STATUS_LABELS.completed },
  { value: "playing", label: STATUS_LABELS.playing },
  { value: "plan_to_play", label: STATUS_LABELS.plan_to_play },
  { value: "avaliado", label: "AVALIADO" },
  { value: "nao_avaliado", label: "NÃO AVALIADO" },
  { value: "disliked", label: STATUS_LABELS.disliked },
];

export default function Biblioteca() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { games } = useGames();
  const { isExpert } = useAuth();
  const { statuses, myReviewFor } = useLibrary();
  const [filter, setFilter] = useState<Filter>("completed");
  const layout = useLayout();

  const filteredGames = useMemo(
    () =>
      games.filter((g) => {
        if (isExpert) return !!myReviewFor(g.id); // especialista: só jogos avaliados
        if (filter === "avaliado") return !!myReviewFor(g.id);
        if (filter === "nao_avaliado") return !!statuses[g.id] && !myReviewFor(g.id);
        return statuses[g.id] === filter;
      }),
    [games, filter, statuses, myReviewFor, isExpert]
  );

  // Quantos jogos em cada filtro (aparece nos botões do site)
  const countFor = (f: Filter) =>
    games.filter((g) =>
      f === "avaliado"
        ? !!myReviewFor(g.id)
        : f === "nao_avaliado"
          ? !!statuses[g.id] && !myReviewFor(g.id)
          : statuses[g.id] === f
    ).length;

  // ============ SITE EM TELA LARGA: filtros centralizados + grade de capas grandes ============
  if (layout !== "phone") {
    const columns = layout === "desktop" ? 6 : 4;
    const blanks = (columns - (filteredGames.length % columns)) % columns;
    return (
      <Screen>
        <ScrollView contentContainerStyle={styles.wide}>
          {/* TEXTO EDITÁVEL */}
          <Text style={[styles.wideTitle, { color: colors.textPrimary }]}>{isExpert ? "Jogos avaliados" : "Minha lista"}</Text>
          {!isExpert && (
            <View style={styles.wideFilters}>
              {FILTERS.map((f) => {
                const active = f.value === filter;
                return (
                  <Pressable key={f.value} onPress={() => setFilter(f.value)} accessibilityRole="button" accessibilityState={{ selected: active }}>
                    {({ hovered }: WebPressState) => (
                      <View
                        style={[
                          styles.widePill,
                          {
                            backgroundColor: active ? colors.accent : hovered ? colors.cardBorder : colors.card,
                            borderColor: active ? colors.accent : colors.cardBorder,
                          },
                        ]}
                      >
                        {active && <Ionicons name="checkmark" size={15} color={colors.onAccent} />}
                        <Text style={[styles.widePillText, { color: active ? colors.onAccent : colors.textPrimary }]}>
                          {f.label.charAt(0) + f.label.slice(1).toLowerCase()}
                        </Text>
                        <View style={[styles.wideCount, { backgroundColor: active ? "rgba(255,255,255,0.25)" : colors.inputBackground }]}>
                          <Text style={{ color: active ? colors.onAccent : colors.textSecondary, fontSize: 12, fontWeight: "700" }}>
                            {countFor(f.value)}
                          </Text>
                        </View>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}
          {filteredGames.length === 0 ? (
            <Text style={[styles.wideEmpty, { color: colors.textSecondary }]}>
              {isExpert
                ? "Você ainda não avaliou nenhum jogo. Abra um jogo no catálogo e deixe sua nota para ele aparecer aqui."
                : "Nenhum jogo nesse filtro ainda. Abra um jogo no catálogo para adicioná-lo à sua lista."}
            </Text>
          ) : (
            <View style={styles.wideGrid}>
              {filteredGames.map((g) => (
                <View key={g.id} style={{ width: `${100 / columns}%`, padding: 9 }}>
                  <ShelfCover
                    game={g}
                    inList={false}
                    myRating={myReviewFor(g.id)?.rating}
                    onPress={() => router.push(`/jogo/${g.id}`)}
                  />
                </View>
              ))}
              {Array.from({ length: blanks }, (_, i) => (
                <View key={`b${i}`} style={{ width: `${100 / columns}%` }} />
              ))}
            </View>
          )}
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar />

      <View style={styles.content}>
        {!isExpert && <FilterPills<Filter> options={FILTERS} selected={filter} onSelect={setFilter} />}

        <FlatList
          data={filteredGames}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const review = myReviewFor(item.id);
            const status = statuses[item.id];
            return (
              <GameCard
                game={item}
                subtitle={isExpert ? review?.body ?? "" : review?.body || (status ? STATUS_LABELS[status] : "")}
                rating={review?.rating}
                onPress={() => router.push(`/jogo/${item.id}`)}
              />
            );
          }}
          ListEmptyComponent={
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
              {isExpert
                ? "Você ainda não avaliou nenhum jogo. Abra um jogo no catálogo e deixe sua nota para ele aparecer aqui."
                : "Nenhum jogo nesse filtro ainda. Abra um jogo no catálogo para adicioná-lo à sua lista."}
            </Text>
          }
        />
      </View>
      <BottomTabs />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, padding: 12 },
  wide: { paddingHorizontal: 24, paddingVertical: 28, gap: 22 },
  wideTitle: { fontSize: 26, fontWeight: "800", textAlign: "center" },
  wideFilters: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10 },
  widePill: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 22, paddingLeft: 16, paddingRight: 8, paddingVertical: 8 },
  widePillText: { fontSize: 14, fontWeight: "700" },
  wideCount: { minWidth: 24, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" },
  wideEmpty: { fontSize: 14, textAlign: "center", marginTop: 30 },
  wideGrid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -9 },
});
