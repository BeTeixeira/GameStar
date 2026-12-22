import React, { useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useAppTheme } from "../theme/ThemeContext";
import { Game } from "../types";
import { FriendActivity } from "../utils/vitrine";
import CarouselArrow from "./CarouselArrow";
import FriendActivityCard from "./FriendActivityCard";
import Skeleton from "./Skeleton";

type Props = {
  items: FriendActivity[] | null; // null = carregando
  getGame: (id: string) => Game | undefined;
  onOpenGame: (id: string) => void;
  vertical: boolean; // computador: cartões em coluna ao lado do destaque; tablet: em linha embaixo
  height?: number;
};

// Quantos cartões aparecem por vez; as setas ‹ › mostram os próximos
const PAGE = 3;

// ============================================================
// "SEUS AMIGOS ESTÃO JOGANDO" (catálogo do site): ao lado do destaque, o que os amigos
// avaliaram ou colocaram na lista, três por vez.
// ============================================================
export default function FriendsActivityPanel({ items, getGame, onOpenGame, vertical, height }: Props) {
  const { colors } = useAppTheme();
  const [page, setPage] = useState(0);
  const valid = (items ?? []).filter((a) => getGame(a.gameId));
  const pages = Math.max(1, Math.ceil(valid.length / PAGE));
  const current = Math.min(page, pages - 1);
  const shown = valid.slice(current * PAGE, current * PAGE + PAGE);

  return (
    <View style={[styles.panel, vertical && { height }]}>
      <View style={styles.head}>
        {/* TEXTO EDITÁVEL */}
        <Text style={[styles.label, { color: colors.textSecondary }]}>SEUS AMIGOS ESTÃO JOGANDO</Text>
        {pages > 1 && (
          <View style={styles.arrows}>
            <CarouselArrow direction="left" size={28} disabled={current === 0} onPress={() => setPage(current - 1)} />
            <CarouselArrow direction="right" size={28} disabled={current >= pages - 1} onPress={() => setPage(current + 1)} />
          </View>
        )}
      </View>
      <View style={[styles.cards, vertical ? styles.column : styles.row]}>
        {items === null
          ? [0, 1, 2].map((i) => <Skeleton key={i} height={undefined} radius={12} style={{ flex: 1 }} />)
          : shown.map((a) => (
              <FriendActivityCard key={a.key} activity={a} game={getGame(a.gameId)!} onPress={() => onOpenGame(a.gameId)} />
            ))}
        {/* casas vazias para os cartões não esticarem na última página */}
        {items !== null && Array.from({ length: PAGE - shown.length }, (_, i) => <View key={`b${i}`} style={{ flex: 1 }} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 10 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 28 },
  label: { fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  arrows: { flexDirection: "row", gap: 6 },
  cards: { flex: 1, gap: 10 },
  column: { flexDirection: "column" },
  row: { flexDirection: "row", height: 80 },
});
