import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { Game, LibraryStatus } from "../types";
import ShelfCover from "./ShelfCover";

type Props = {
  title: string;
  games: Game[];
  columns: number; // capas por linha (9 no computador, 5 no tablet)
  statuses: Record<string, LibraryStatus>;
  ratingFor: (gameId: string) => number | undefined;
  onOpenGame: (gameId: string) => void;
  onSeeAll?: () => void;
};

// PRATELEIRA DO CATÁLOGO (site): título à esquerda, "Ver tudo" à direita e uma linha de capas.
// Quando há menos jogos que colunas, as casas que sobram ficam vazias (as capas não esticam).
export default function CategoryShelf({ title, games, columns, statuses, ratingFor, onOpenGame, onSeeAll }: Props) {
  const { colors } = useAppTheme();
  const shown = games.slice(0, columns);
  const blanks = Math.max(0, columns - shown.length);

  return (
    <View style={styles.shelf}>
      <View style={styles.head}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        {onSeeAll && (
          <Pressable onPress={onSeeAll} style={styles.seeAll} accessibilityRole="link" accessibilityLabel={`Ver tudo de ${title}`}>
            {/* TEXTO EDITÁVEL */}
            <Text style={[styles.seeAllText, { color: colors.accent }]}>Ver tudo</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.accent} />
          </Pressable>
        )}
      </View>
      <View style={styles.row}>
        {shown.map((g) => (
          <ShelfCover
            key={g.id}
            game={g}
            inList={!!statuses[g.id]}
            myRating={ratingFor(g.id)}
            onPress={() => onOpenGame(g.id)}
          />
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <View key={`blank-${i}`} style={styles.blank} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shelf: { gap: 12 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 18, fontWeight: "700" },
  seeAll: { flexDirection: "row", alignItems: "center", gap: 2 },
  seeAllText: { fontSize: 13, fontWeight: "600" },
  row: { flexDirection: "row", gap: 16 },
  blank: { flex: 1 },
});
