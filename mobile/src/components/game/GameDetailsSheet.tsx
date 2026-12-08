import React, { useState } from "react";
import { Modal, View, Text, TouchableOpacity, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { Game } from "../../types";
import GameCover from "../GameCover";
import ScreenshotGallery from "../ScreenshotGallery";
import StarRating from "../StarRating";

// "Detalhes ›" da página do jogo: tudo o que saiu da tela principal (capa grande,
// gêneros/estúdio/ano, sinopse, fotos e as notas). Abre por cima da página, então
// ao fechar a aba, o filtro e a rolagem dos comentários continuam onde estavam.
export type RatingStats = {
  userAverage: number | null; // 0–5 estrelas
  userCount: number;
  expertAverage: number | null;
  expertCount: number;
  breakdown: { stars: number; count: number }[];
  total: number;
};

type Props = { visible: boolean; game: Game; stats: RatingStats; onClose: () => void };

export default function GameDetailsSheet({ visible, game, stats, onClose }: Props) {
  const { colors } = useAppTheme();
  const [showBreakdown, setShowBreakdown] = useState(false);
  const meta = [game.genre, game.developer, game.year].filter(Boolean).join(" · ");

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top", "bottom"]}>
        <View style={[styles.header, { borderColor: colors.cardBorder }]}>
          {/* TEXTO EDITÁVEL */}
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Detalhes</Text>
          <TouchableOpacity onPress={onClose} hitSlop={12} accessibilityLabel="Fechar detalhes">
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <GameCover image={game.image} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>{game.title}</Text>
          {!!meta && <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{meta}</Text>}

          {/* Categoria principal (destaque) e estilos da planilha de categorias */}
          {!!game.category && (
            <View style={styles.tags}>
              {[game.category, ...game.styles].map((tag, i) => (
                <Text
                  key={tag}
                  maxFontSizeMultiplier={1.3}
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

          {/* TEXTOS EDITÁVEIS */}
          <Text style={[styles.section, { color: colors.textPrimary }]}>Sinopse</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 14, lineHeight: 20 }}>
            {game.description || "Sem sinopse cadastrada."}
          </Text>

          <ScreenshotGallery screenshots={game.screenshots} />

          <Text style={[styles.section, { color: colors.textPrimary }]}>Notas</Text>
          <View style={styles.ratings}>
            <RatingColumn label="Usuários" average={stats.userAverage} count={stats.userCount} />
            <RatingColumn label="Nota especialista" average={stats.expertAverage} count={stats.expertCount} />
          </View>
          <TouchableOpacity
            onPress={() => setShowBreakdown((v) => !v)}
            style={[styles.more, { borderColor: colors.cardBorder }]}
          >
            <Text style={{ fontSize: 13, color: colors.textPrimary }}>{showBreakdown ? "Menos notas" : "Mais notas"}</Text>
          </TouchableOpacity>
          {showBreakdown && (
            <View style={[styles.breakdown, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              {stats.breakdown.map(({ stars, count }) => (
                <View key={stars} style={styles.barRow}>
                  <Text style={[styles.barLabel, { color: colors.textSecondary }]}>{stars}★</Text>
                  <View style={[styles.track, { backgroundColor: colors.cardBorder }]}>
                    <View
                      style={[
                        styles.fill,
                        { backgroundColor: colors.star, width: `${stats.total ? (count / stats.total) * 100 : 0}%` },
                      ]}
                    />
                  </View>
                  <Text style={[styles.barLabel, { color: colors.textSecondary }]}>{count}</Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function RatingColumn({ label, average, count }: { label: string; average: number | null; count: number }) {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
        {label} {average !== null ? `(${average.toFixed(1).replace(".", ",")} · ${count})` : ""}
      </Text>
      {average !== null ? (
        <StarRating rating={average} size={16} />
      ) : (
        <Text style={{ fontSize: 12, color: colors.textSecondary }}>Sem notas</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  tag: { fontSize: 11, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  headerTitle: { fontSize: 17, fontWeight: "700" },
  content: { padding: 16, gap: 6, paddingBottom: 32 },
  title: { fontSize: 20, fontWeight: "800", marginTop: 8 },
  section: { fontSize: 15, fontWeight: "700", marginTop: 14 },
  ratings: { flexDirection: "row", gap: 28, flexWrap: "wrap" },
  more: { alignSelf: "flex-start", borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, marginTop: 8 },
  breakdown: { borderWidth: 1, borderRadius: 10, padding: 10, gap: 6, marginTop: 8 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  barLabel: { fontSize: 12, width: 26 },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
});
