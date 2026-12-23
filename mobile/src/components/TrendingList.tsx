import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { TrendingGame } from "../types";
import { formatStars, plural } from "../utils/social";
import SectionHeader from "./SectionHeader";

// Lista de jogos com mais comentários na semana: posição, capa pequena, nome, nota e
// quantos comentários. Mostra os primeiros; "Ver tudo" abre o resto ali mesmo.
type Props = {
  title: string;
  items: TrendingGame[];
  onOpenGame: (gameId: string) => void;
};

const SHOWN = 3;

export default function TrendingList({ title, items, onOpenGame }: Props) {
  const { colors } = useAppTheme();
  const [open, setOpen] = useState(false);
  const shown = open ? items : items.slice(0, SHOWN);
  return (
    <View style={styles.section}>
      {/* TEXTOS EDITÁVEIS */}
      <SectionHeader
        title={title}
        action={items.length > SHOWN ? (open ? "Ver menos" : "Ver tudo") : undefined}
        onAction={() => setOpen(!open)}
      />
      <View style={[styles.box, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        {shown.map(({ game, commentCount, stars }, i) => (
          <TouchableOpacity
            key={game.id}
            style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.cardBorder }]}
            onPress={() => onOpenGame(game.id)}
            accessibilityRole="button"
            accessibilityLabel={`${i + 1}º, ${game.title}, ${plural(commentCount, "comentário", "comentários")}`}
          >
            <Text style={[styles.position, { color: colors.accent }]} maxFontSizeMultiplier={1.2}>
              {i + 1}
            </Text>
            <View style={[styles.cover, { backgroundColor: colors.inputBackground }]}>
              {game.cover ? (
                <Image source={{ uri: game.cover }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <Ionicons name="image-outline" size={16} color={colors.textSecondary} />
              )}
            </View>
            <View style={styles.info}>
              <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
                {game.title}
              </Text>
              <View style={styles.meta}>
                {stars !== null && (
                  <>
                    <Ionicons name="star" size={11} color={colors.star} />
                    <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{formatStars(stars)} ·</Text>
                  </>
                )}
                <Text style={{ color: colors.textSecondary, fontSize: 12, flexShrink: 1 }} numberOfLines={1}>
                  {plural(commentCount, "comentário", "comentários")}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 18 },
  box: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9 },
  position: { fontSize: 16, fontWeight: "800", minWidth: 20, textAlign: "center" },
  cover: { width: 34, height: 51, borderRadius: 6, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  info: { flex: 1, gap: 3 },
  title: { fontSize: 13, fontWeight: "600" },
  meta: { flexDirection: "row", alignItems: "center", gap: 4 },
});
