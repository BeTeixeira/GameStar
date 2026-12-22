import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useAppTheme } from "../../theme/ThemeContext";
import { Game } from "../../types";
import StarRating from "../StarRating";
import ScreenshotGallery from "../ScreenshotGallery";
import { RatingStats } from "./GameDetailsSheet";

type Props = { game: Game; stats: RatingStats; show: "notes" | "synopsis" };

// ============================================================
// ABAS "NOTAS" E "SINOPSE" DA PÁGINA DO JOGO NO SITE (tela larga).
// No celular essas informações ficam em "Detalhes ›" (GameDetailsSheet).
// ============================================================
export default function GameInfoPanel({ game, stats, show }: Props) {
  const { colors } = useAppTheme();

  if (show === "synopsis") {
    return (
      <View style={styles.panel}>
        {!!game.category && (
          <View style={styles.tags}>
            {[game.category, ...game.styles].map((tag, i) => (
              <Text
                key={tag}
                style={[
                  styles.tag,
                  i === 0
                    ? { color: colors.accent, borderColor: colors.accent }
                    : { color: colors.textSecondary, borderColor: colors.cardBorder },
                ]}
              >
                {tag}
              </Text>
            ))}
          </View>
        )}
        {/* TEXTO EDITÁVEL */}
        <Text style={[styles.body, { color: colors.textSecondary }]}>{game.description || "Sem sinopse cadastrada."}</Text>
        <ScreenshotGallery screenshots={game.screenshots} />
      </View>
    );
  }

  return (
    <View style={[styles.panel, styles.notes]}>
      <View style={styles.columns}>
        {/* TEXTOS EDITÁVEIS */}
        <RatingColumn label="Usuários" average={stats.userAverage} count={stats.userCount} />
        <RatingColumn label="Nota especialista" average={stats.expertAverage} count={stats.expertCount} />
      </View>
      <View style={[styles.breakdown, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        {stats.breakdown.map(({ stars, count }) => (
          <View key={stars} style={styles.barRow}>
            <Text style={[styles.barLabel, { color: colors.textSecondary }]}>{stars}★</Text>
            <View style={[styles.track, { backgroundColor: colors.cardBorder }]}>
              <View
                style={[styles.fill, { backgroundColor: colors.star, width: `${stats.total ? (count / stats.total) * 100 : 0}%` }]}
              />
            </View>
            <Text style={[styles.barLabel, { color: colors.textSecondary }]}>{count}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function RatingColumn({ label, average, count }: { label: string; average: number | null; count: number }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 13, color: colors.textSecondary }}>
        {label} {average !== null ? `(${average.toFixed(1).replace(".", ",")} · ${count})` : ""}
      </Text>
      {average !== null ? (
        <StarRating rating={average} size={20} />
      ) : (
        <Text style={{ fontSize: 13, color: colors.textSecondary }}>Sem notas</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { paddingVertical: 20, gap: 14 },
  notes: { maxWidth: 560 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: { fontSize: 12, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  body: { fontSize: 15, lineHeight: 23, maxWidth: 820 },
  columns: { flexDirection: "row", gap: 40 },
  breakdown: { borderWidth: 1, borderRadius: 10, padding: 14, gap: 8 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  barLabel: { fontSize: 13, width: 28 },
  track: { flex: 1, height: 7, borderRadius: 4, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4 },
});
