import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { ApiGameFriendsSummary, Game } from "../types";
import HeroArt from "./HeroArt";
import AvatarStack from "./AvatarStack";
import StarRating from "./StarRating";
import { gameGenres } from "../utils/gameGenres";

type Props = {
  game: Game;
  friends: ApiGameFriendsSummary | null; // amigos que jogaram (GET /games/{id}/friends)
  inList: boolean; // o jogo já está na lista do usuário
  onPlayLater: () => void;
  onOpen: () => void;
  height: number;
};

// ============================================================
// DESTAQUE GRANDE DO CATÁLOGO (site): arte larga do jogo, amigos que jogaram,
// título, nota dos amigos, gênero e ano, e os botões "Jogar depois" e "Ver jogo".
// ============================================================
export default function HeroSpotlight({ game, friends, inList, onPlayLater, onOpen, height }: Props) {
  const { colors } = useAppTheme();
  const kind = game.category || gameGenres(game)[0] || "";
  // Nota média dos amigos (API em 1–10, o app mostra 1–5)
  const average = friends?.friend_average != null ? friends.friend_average / 2 : null;
  const friendCount = friends?.friend_count ?? 0;

  return (
    <Pressable onPress={onOpen} style={[styles.card, { height, borderColor: colors.cardBorder }]} accessibilityRole="link">
      <HeroArt game={game} fade="left" fit="whole" />
      <View style={styles.body}>
        {friendCount > 0 && friends && (
          <View style={styles.friendsRow}>
            <AvatarStack friends={friends.friends} size={30} />
            {/* TEXTO EDITÁVEL */}
            <Text style={[styles.friendsText, { color: colors.textPrimary }]}>
              {friendCount === 1 ? "1 amigo jogou" : `${friendCount} amigos jogaram`}
            </Text>
          </View>
        )}
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
          {game.title}
        </Text>
        <View style={styles.metaRow}>
          {average != null && (
            <>
              <StarRating rating={average} size={14} />
              <Text style={[styles.meta, { color: colors.textPrimary }]}>{average.toFixed(1).replace(".", ",")}</Text>
            </>
          )}
          <Text style={[styles.meta, { color: colors.textPrimary }]}>
            {(average != null ? "· " : "") + [kind, game.year].filter(Boolean).join(" · ")}
          </Text>
        </View>
        <View style={styles.buttons}>
          <Pressable
            onPress={onPlayLater}
            style={[styles.button, { backgroundColor: colors.accent }]}
            accessibilityRole="button"
          >
            <Ionicons name={inList ? "checkmark" : "add"} size={16} color={colors.onAccent} />
            {/* TEXTO EDITÁVEL */}
            <Text style={[styles.buttonText, { color: colors.onAccent }]}>{inList ? "Na sua lista" : "Jogar depois"}</Text>
          </Pressable>
          <Pressable onPress={onOpen} style={[styles.button, styles.outline, { borderColor: colors.accent }]} accessibilityRole="button">
            {/* TEXTO EDITÁVEL */}
            <Text style={[styles.buttonText, { color: colors.textPrimary }]}>Ver jogo</Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, borderWidth: 1, overflow: "hidden", justifyContent: "flex-end" },
  body: { padding: 24, gap: 10, maxWidth: 560 },
  friendsRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  friendsText: { fontSize: 13 },
  title: { fontSize: 32, fontWeight: "800", textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 8 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  meta: { fontSize: 14 },
  buttons: { flexDirection: "row", gap: 10, marginTop: 4 },
  button: { flexDirection: "row", alignItems: "center", gap: 6, height: 38, paddingHorizontal: 16, borderRadius: 8 },
  outline: { borderWidth: 1 },
  buttonText: { fontSize: 14, fontWeight: "700" },
});
