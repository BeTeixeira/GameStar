import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { ApiGameFriendsSummary, Game, LibraryStatus } from "../../types";
import { WEB_CONTENT_MAX_WIDTH, WebPressState } from "../../utils/useLayout";
import HeroArt from "../HeroArt";
import AvatarStack from "../AvatarStack";
import StarRating from "../StarRating";

type Props = {
  game: Game;
  headline: number | null; // nota média em estrelas (1–5)
  friends: ApiGameFriendsSummary | null;
  status: LibraryStatus | undefined;
  showStatus: boolean; // especialista não tem lista
  statusError: string | null;
  onSetStatus: (status: LibraryStatus) => void; // tocar no status já marcado tira da lista
  compact: boolean; // tablet: arte mais baixa e capa menor
};

// TEXTOS EDITÁVEIS — botões de status do topo do jogo no site
const STATUS_BUTTONS: { value: LibraryStatus; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: "completed", label: "Zerei", icon: "checkmark-circle" },
  { value: "playing", label: "Jogando", icon: "play" },
  { value: "plan_to_play", label: "Depois", icon: "time-outline" },
  { value: "disliked", label: "Não gostei", icon: "thumbs-down-outline" },
];

// ============================================================
// TOPO DA PÁGINA DO JOGO NO SITE (tela larga): arte larga nítida, escurecida embaixo,
// capa grande à esquerda, título, nota · gênero · desenvolvedora · ano, os botões de
// status e, no canto direito, o cartão "Amigos que jogaram".
// No celular o topo continua sendo o GameBanner.
// ============================================================
export default function GameHeroHeader({ game, headline, friends, status, showStatus, statusError, onSetStatus, compact }: Props) {
  const { colors } = useAppTheme();
  const meta = [game.category || game.genre.split(",")[0]?.trim(), game.developer, game.year].filter(Boolean).join(" · ");
  const coverWidth = compact ? 130 : 170;
  const friendAverage = friends?.friend_average != null ? friends.friend_average / 2 : null;
  const showFriends = !!friends && friends.friend_count > 0;

  return (
    <View style={[styles.hero, { height: compact ? 360 : 420 }]}>
      <HeroArt game={game} fade="bottom" />
      <View style={styles.inner}>
        <View style={[styles.cover, { width: coverWidth, borderColor: colors.cardBorder, backgroundColor: colors.card }]}>
          {game.image ? (
            <Image source={game.image} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <Ionicons name="image-outline" size={28} color={colors.textSecondary} />
          )}
        </View>

        <View style={styles.info}>
          <Text style={[styles.title, { color: colors.textPrimary, fontSize: compact ? 30 : 38 }]} numberOfLines={2} accessibilityRole="header">
            {game.title}
          </Text>
          <View style={styles.metaRow}>
            {headline !== null && (
              <>
                <StarRating rating={headline} size={16} />
                <Text style={[styles.score, { color: colors.textPrimary }]}>{headline.toFixed(1).replace(".", ",")}</Text>
              </>
            )}
            {!!meta && (
              <Text style={[styles.meta, { color: colors.textPrimary }]} numberOfLines={1}>
                {headline !== null ? "· " : ""}
                {meta}
              </Text>
            )}
          </View>
          {showStatus && (
            <View style={styles.buttons}>
              {STATUS_BUTTONS.map((b) => {
                const selected = status === b.value;
                return (
                  <Pressable
                    key={b.value}
                    onPress={() => onSetStatus(b.value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={({ hovered }: WebPressState) => [
                      styles.statusButton,
                      selected
                        ? { backgroundColor: colors.accent, borderColor: colors.accent }
                        : { backgroundColor: colors.card + "CC", borderColor: hovered ? colors.accent : colors.cardBorder },
                    ]}
                  >
                    <Ionicons name={b.icon} size={15} color={selected ? colors.onAccent : colors.textSecondary} />
                    <Text style={[styles.statusText, { color: selected ? colors.onAccent : colors.textPrimary }]}>{b.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          {statusError && <Text style={{ color: colors.danger, fontSize: 12 }}>{statusError}</Text>}
        </View>

        {/* AMIGOS QUE JOGARAM — some se nenhum amigo jogou */}
        {showFriends && (
          <View style={[styles.friendsCard, { backgroundColor: colors.card + "E6", borderColor: colors.cardBorder }]}>
            <View style={styles.friendsHead}>
              {/* TEXTO EDITÁVEL */}
              <Text style={[styles.friendsTitle, { color: colors.textPrimary }]}>Amigos que jogaram</Text>
              {friendAverage !== null && (
                <View style={styles.friendsAvg}>
                  <Ionicons name="star" size={12} color={colors.star} />
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{friendAverage.toFixed(1).replace(".", ",")}</Text>
                </View>
              )}
            </View>
            <AvatarStack friends={friends.friends} size={30} max={6} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { width: "100%", overflow: "hidden", justifyContent: "flex-end" },
  inner: {
    width: "100%",
    maxWidth: WEB_CONTENT_MAX_WIDTH + 200,
    alignSelf: "center",
    paddingHorizontal: 40,
    paddingBottom: 18,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 26,
  },
  cover: { aspectRatio: 2 / 3, borderRadius: 10, borderWidth: 1, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  info: { flex: 1, gap: 10, paddingBottom: 4 },
  title: { fontWeight: "800", textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 10 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  score: { fontSize: 16, fontWeight: "800" },
  meta: { fontSize: 16, flexShrink: 1 },
  buttons: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 4 },
  statusButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    minWidth: 120,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: { fontSize: 14, fontWeight: "600" },
  friendsCard: { width: 290, borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  friendsHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  friendsTitle: { fontSize: 14, fontWeight: "700" },
  friendsAvg: { flexDirection: "row", alignItems: "center", gap: 3 },
});
