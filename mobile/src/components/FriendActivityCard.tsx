import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { Game } from "../types";
import { FriendActivity } from "../utils/vitrine";
import { WebPressState } from "../utils/useLayout";
import Avatar from "./Avatar";
import StarRating from "./StarRating";

type Props = {
  activity: FriendActivity;
  game: Game;
  onPress: () => void;
};

// TEXTOS EDITÁVEIS — o que aparece depois do nome do amigo
const ACTION: Record<FriendActivity["kind"], string> = {
  review: "avaliou",
  playing: "está jogando",
  completed: "zerou",
  plan_to_play: "quer jogar",
  disliked: "não gostou",
};

// Cartão da atividade de um amigo (catálogo do site): capa, nome do jogo e
// "fulano avaliou ★★★★" / "está jogando" / "zerou" / "quer jogar".
export default function FriendActivityCard({ activity, game, onPress }: Props) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onPress} style={styles.fill} accessibilityRole="link" accessibilityLabel={`${activity.friend.username} ${ACTION[activity.kind]} ${game.title}`}>
      {({ hovered }: WebPressState) => (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card + "E6", borderColor: hovered ? colors.accent : colors.cardBorder },
          ]}
        >
          <View style={[styles.cover, { backgroundColor: colors.inputBackground }]}>
            {game.image ? (
              <Image source={game.image} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <Ionicons name="image-outline" size={18} color={colors.textSecondary} />
            )}
          </View>
          <View style={styles.body}>
            <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
              {game.title}
            </Text>
            <View style={styles.who}>
              <Avatar avatarUrl={activity.friend.avatarUrl} crop={activity.friend.avatarCrop} name={activity.friend.username} size={18} />
              <Text style={[styles.action, { color: colors.textSecondary }]} numberOfLines={1}>
                <Text style={{ color: colors.textPrimary, fontWeight: "700" }}>{activity.friend.username}</Text> {ACTION[activity.kind]}
              </Text>
            </View>
            {activity.rating != null && <StarRating rating={activity.rating} size={11} />}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5, overflow: "hidden" },
  cover: { width: 38, height: 54, borderRadius: 6, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  body: { flex: 1, gap: 3, minWidth: 0 },
  title: { fontSize: 14, fontWeight: "700" },
  who: { flexDirection: "row", alignItems: "center", gap: 6 },
  action: { fontSize: 12, flexShrink: 1 },
});
