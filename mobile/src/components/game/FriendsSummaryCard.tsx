import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useAppTheme } from "../../theme/ThemeContext";
import { ApiGameFriendsSummary } from "../../types";
import Avatar from "../Avatar";
import StarRating from "../StarRating";

// Topo da aba "Amigos": avatares (até 3), quantos amigos jogaram, a média deles
// e quantos estão jogando agora.
type Props = { summary: ApiGameFriendsSummary };

export default function FriendsSummaryCard({ summary }: Props) {
  const { colors } = useAppTheme();
  const stars = summary.friend_average === null ? null : summary.friend_average / 2;
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      <View style={styles.avatars}>
        {summary.friends.map((f, i) => (
          <Avatar
            key={f.id}
            avatarUrl={f.avatar_url}
            crop={f.avatar_crop}
            name={f.display_name || f.username}
            size={34}
            borderColor={colors.card}
            style={{ marginLeft: i === 0 ? 0 : -10 }}
          />
        ))}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {/* TEXTOS EDITÁVEIS */}
        <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "700" }}>
          {summary.friend_count} {summary.friend_count === 1 ? "amigo jogou" : "amigos jogaram"}
        </Text>
        {stars !== null && (
          <View style={styles.row}>
            <StarRating rating={stars} size={12} />
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
              {stars.toFixed(1).replace(".", ",")} média dos amigos
            </Text>
          </View>
        )}
        {summary.playing_now > 0 && (
          <Text style={{ color: colors.success, fontSize: 12, fontWeight: "600" }}>
            {summary.playing_now} jogando agora
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 12, padding: 12, marginHorizontal: 16, marginVertical: 10 },
  avatars: { flexDirection: "row" },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
});
