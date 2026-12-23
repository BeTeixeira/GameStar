import React from "react";
import { Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { ApiGameFriendsSummary } from "../../types";
import { friendsLine } from "../../utils/social";
import AvatarStack from "../AvatarStack";

// Página do jogo no celular: "4 amigos jogaram · média 4,6 · Rafa e Cauê zeraram".
// Tocar abre a lista completa (GameFriendsSheet).
type Props = { summary: ApiGameFriendsSummary; onPress: () => void };

export default function FriendsSummaryCard({ summary, onPress }: Props) {
  const { colors } = useAppTheme();
  const line = friendsLine(summary);
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${line}. Ver a lista`}
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
    >
      <AvatarStack friends={summary.friends} size={32} max={3} />
      <Text style={[styles.text, { color: colors.textPrimary }]}>{line}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 12, padding: 12, marginHorizontal: 16, marginBottom: 10 },
  text: { flex: 1, fontSize: 13, fontWeight: "600", lineHeight: 18 },
});
