import React, { useRef, useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet, NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { Game, LibraryStatus } from "../types";
import { useWebDragScroll } from "../utils/useWebDragScroll";
import ShelfCover from "./ShelfCover";
import CarouselArrow from "./CarouselArrow";

type Props = {
  title: string;
  games: Game[];
  columns: number; // capas visíveis por vez (9 no computador, 5 no tablet)
  statuses: Record<string, LibraryStatus>;
  ratingFor: (gameId: string) => number | undefined;
  onOpenGame: (gameId: string) => void;
  onAddGame?: (gameId: string) => void; // "+" da capa: coloca em "Quero jogar"
  onSeeAll?: () => void;
};

const GAP = 16;

// ============================================================
// PRATELEIRA DO CATÁLOGO (site): título à esquerda, "Ver tudo" à direita e uma fileira
// de capas que rola para o lado. Dá para arrastar com o mouse (ou o dedo) e usar as
// setas ‹ ›, que andam uma "página" de capas por vez.
// ============================================================
export default function CategoryShelf({ title, games, columns, statuses, ratingFor, onOpenGame, onAddGame, onSeeAll }: Props) {
  const { colors } = useAppTheme();
  const scrollRef = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const [offset, setOffset] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const itemWidth = width > 0 ? (width - GAP * (columns - 1)) / columns : 0;
  useWebDragScroll(scrollRef, itemWidth > 0);
  const step = (itemWidth + GAP) * Math.max(1, columns - 1); // uma página, deixando uma capa de referência
  const canLeft = offset > 4;
  const canRight = offset + width < contentWidth - 4;

  const scrollBy = (delta: number) => {
    const x = Math.max(0, Math.min(offset + delta, contentWidth - width));
    scrollRef.current?.scrollTo({ x, animated: true });
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setOffset(e.nativeEvent.contentOffset.x);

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
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {itemWidth > 0 && (
          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={32}
            onContentSizeChange={(w) => setContentWidth(w)}
            contentContainerStyle={styles.row}
          >
            {games.map((g) => (
              <ShelfCover
                key={g.id}
                game={g}
                width={itemWidth}
                inList={!!statuses[g.id]}
                myRating={ratingFor(g.id)}
                onPress={() => onOpenGame(g.id)}
                onAdd={onAddGame ? () => onAddGame(g.id) : undefined}
              />
            ))}
          </ScrollView>
        )}
        {/* Setas no meio da altura das capas */}
        {canLeft && (
          <CarouselArrow direction="left" onPress={() => scrollBy(-step)} style={[styles.arrow, { left: -18, top: (itemWidth * 1.5) / 2 - 19 }]} />
        )}
        {canRight && (
          <CarouselArrow direction="right" onPress={() => scrollBy(step)} style={[styles.arrow, { right: -18, top: (itemWidth * 1.5) / 2 - 19 }]} />
        )}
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
  // paddingTop: espaço para a capa "subir" no hover sem ser cortada
  row: { gap: GAP, paddingTop: 4 },
  arrow: { position: "absolute" },
});
