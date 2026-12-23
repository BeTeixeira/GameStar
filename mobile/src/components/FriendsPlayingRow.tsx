import React from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { FriendPlaying } from "../types";
import { formatStars } from "../utils/social";
import Avatar from "./Avatar";
import SectionHeader from "./SectionHeader";

// "Seus amigos estão jogando" no Catálogo: capas lado a lado, com a foto do amigo no
// canto, o nome do jogo e a nota. Sem amigos jogando, a tela não mostra esta seção.
type Props = { items: FriendPlaying[]; onOpenGame: (gameId: string) => void; onSeeAll: () => void };

export default function FriendsPlayingRow({ items, onOpenGame, onSeeAll }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.section}>
      {/* TEXTOS EDITÁVEIS */}
      <SectionHeader title="Seus amigos estão jogando" action="Ver tudo" onAction={onSeeAll} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
        {items.map(({ friend, game, stars }) => (
          <TouchableOpacity
            key={friend.id}
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => onOpenGame(game.id)}
            accessibilityRole="button"
            accessibilityLabel={`${game.title}, ${friend.name} está jogando`}
          >
            <View style={[styles.cover, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              {game.cover ? (
                <Image source={{ uri: game.cover }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
              ) : (
                <Ionicons name="image-outline" size={24} color={colors.textSecondary} />
              )}
              <Avatar
                avatarUrl={friend.avatarUrl}
                crop={friend.avatarCrop}
                name={friend.name}
                size={30}
                borderColor={colors.card}
                style={styles.avatar}
              />
            </View>
            <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
              {game.title}
            </Text>
            {stars !== null && (
              <View style={styles.rating}>
                <Ionicons name="star" size={11} color={colors.star} />
                <Text style={{ color: colors.textSecondary, fontSize: 11 }}>{formatStars(stars)}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 18 },
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: { gap: 10 },
  card: { width: 104 },
  cover: { width: 104, aspectRatio: 2 / 3, borderRadius: 10, borderWidth: 1, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  avatar: { position: "absolute", left: 6, bottom: 6 },
  title: { fontSize: 12, fontWeight: "600", marginTop: 5 },
  rating: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
});
