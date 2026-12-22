import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { useGames } from "../context/GamesContext";

// Jogos favoritos do perfil (a API aceita até 6 desde a versão web)
export const MAX_FEATURED = 6;

type Props = {
  gameIds: string[];
  // selo embaixo da capa: a nota que o dono deu ("★ 4") ou a lista em que o jogo está
  badgeFor: (gameId: string) => string | null;
  onOpenGame: (gameId: string) => void;
  onEdit?: () => void; // só no próprio perfil: mostra "Editar" e as casas vazias
};

// JOGOS FAVORITOS ("Em destaque") — até 6 jogos escolhidos pelo dono, em linhas de 3, com a capa no formato do jogo (2:3).
// Para os outros, sem destaques o bloco não aparece.
export default function FeaturedGames({ gameIds, badgeFor, onOpenGame, onEdit }: Props) {
  const { colors } = useAppTheme();
  const { getGame } = useGames();
  const games = gameIds.map((id) => getGame(id)).filter((game) => !!game);
  if (games.length === 0 && !onEdit) return null;

  const empty = onEdit ? MAX_FEATURED - games.length : 0;

  return (
    <View>
      <View style={styles.head}>
        {/* TEXTO EDITÁVEL */}
        <Text style={[styles.title, { color: colors.textPrimary }]}>Em destaque</Text>
        {onEdit && (
          <TouchableOpacity onPress={onEdit} hitSlop={8} style={styles.edit}>
            <Ionicons name="create-outline" size={14} color={colors.accent} />
            <Text style={{ fontSize: 12, fontWeight: "600", color: colors.accent }}>Editar</Text>
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.row}>
        {games.map((game) => {
          const badge = badgeFor(game.id);
          return (
            <TouchableOpacity key={game.id} style={styles.cell} onPress={() => onOpenGame(game.id)} activeOpacity={0.85}>
              <View style={[styles.cover, { backgroundColor: colors.inputBackground, borderColor: colors.cardBorder }]}>
                {game.image ? (
                  <Image source={game.image} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : (
                  <Ionicons name="game-controller-outline" size={26} color={colors.textSecondary} />
                )}
              </View>
              <Text numberOfLines={2} style={[styles.name, { color: colors.textPrimary }]}>
                {game.title}
              </Text>
              {badge && (
                <View style={[styles.badge, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  <Text maxFontSizeMultiplier={1.3} style={[styles.badgeText, { color: colors.star }]}>
                    {badge}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
        {Array.from({ length: empty }, (_, i) => (
          <TouchableOpacity key={`empty-${i}`} style={styles.cell} onPress={onEdit} activeOpacity={0.85}>
            <View style={[styles.cover, styles.emptyCover, { borderColor: colors.cardBorder }]}>
              <Ionicons name="add" size={24} color={colors.accent} />
              {/* TEXTO EDITÁVEL */}
              <Text style={{ fontSize: 11, color: colors.accent, fontWeight: "600" }}>Adicionar</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  title: { fontSize: 14, fontWeight: "700" },
  edit: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 2 },
  row: { flexDirection: "row", flexWrap: "wrap", columnGap: "3.5%", rowGap: 12 },
  cell: { width: "31%" },
  cover: { aspectRatio: 2 / 3, borderRadius: 10, borderWidth: 1, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  emptyCover: { borderStyle: "dashed", gap: 2 },
  name: { fontSize: 12, fontWeight: "600", marginTop: 6, lineHeight: 15 },
  badge: { alignSelf: "flex-start", borderRadius: 8, borderWidth: 1, paddingHorizontal: 6, paddingVertical: 2, marginTop: 4 },
  badgeText: { fontSize: 10, fontWeight: "700" },
});
