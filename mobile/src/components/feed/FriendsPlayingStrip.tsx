import React from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { FriendPlaying } from "../../types";
import Avatar from "../Avatar";
import SectionHeader from "../SectionHeader";

// "Amigos jogando agora" no começo do Feed: a capa do jogo dentro do anel, a foto do
// amigo no canto e o nome embaixo. Tocar abre o jogo.
// Altura fixa: o primeiro cartão do Feed desconta este espaço.
export const FRIENDS_STRIP_HEIGHT = 126;

const RING = 62;

type Props = { items: FriendPlaying[]; onOpenGame: (gameId: string) => void; onSeeAll: () => void };

export default function FriendsPlayingStrip({ items, onOpenGame, onSeeAll }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.strip, { backgroundColor: colors.background, borderColor: colors.cardBorder }]}>
      <View style={styles.head}>
        {/* TEXTOS EDITÁVEIS */}
        <SectionHeader title="Amigos jogando agora" action="Ver todos" onAction={onSeeAll} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {items.map(({ friend, game }) => (
          <TouchableOpacity
            key={friend.id}
            style={styles.item}
            onPress={() => onOpenGame(game.id)}
            accessibilityRole="button"
            accessibilityLabel={`${friend.name} está jogando ${game.title}`}
          >
            <View>
              <LinearGradient colors={[colors.accent, colors.star]} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={styles.ring}>
                <View style={[styles.cover, { backgroundColor: colors.card, borderColor: colors.background }]}>
                  {game.cover ? (
                    <Image source={{ uri: game.cover }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />
                  ) : (
                    <Ionicons name="game-controller-outline" size={20} color={colors.textSecondary} />
                  )}
                </View>
              </LinearGradient>
              <Avatar
                avatarUrl={friend.avatarUrl}
                crop={friend.avatarCrop}
                name={friend.name}
                size={24}
                borderColor={colors.background}
                style={styles.avatar}
              />
            </View>
            <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {friend.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { height: FRIENDS_STRIP_HEIGHT, paddingTop: 8, borderBottomWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  head: { paddingHorizontal: 16 },
  row: { paddingHorizontal: 12, gap: 6 },
  item: { width: 74, alignItems: "center" },
  ring: { width: RING, height: RING, borderRadius: RING / 2, alignItems: "center", justifyContent: "center" },
  cover: {
    width: RING - 5,
    height: RING - 5,
    borderRadius: (RING - 5) / 2,
    borderWidth: 2,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: { position: "absolute", right: -3, bottom: -2 },
  name: { fontSize: 11, marginTop: 3, paddingVertical: 1, maxWidth: 74 },
});
