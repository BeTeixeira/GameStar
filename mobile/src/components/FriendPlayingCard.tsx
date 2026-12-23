import React from "react";
import { StyleSheet, TouchableOpacity } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { FriendPlaying } from "../types";
import FriendCard from "./FriendCard";

// "Jogando agora" na tela Amigos: quem é, qual jogo, desde quando e a capa pequena.
// O nome abre o perfil; a capa abre o jogo.
type Props = { item: FriendPlaying; since: string; onOpenGame: () => void; onOpenProfile: () => void };

export default function FriendPlayingCard({ item, since, onOpenGame, onOpenProfile }: Props) {
  const { colors } = useAppTheme();
  const { friend, game } = item;
  return (
    <FriendCard
      username={friend.name}
      avatarUrl={friend.avatarUrl}
      avatarCrop={friend.avatarCrop}
      info={`${game.title} · ${since}`}
      onPressName={onOpenProfile}
      actions={
        <TouchableOpacity
          onPress={onOpenGame}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`Abrir ${game.title}`}
          style={[styles.cover, { backgroundColor: colors.inputBackground }]}
        >
          {game.cover ? (
            <Image source={{ uri: game.cover }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <Ionicons name="image-outline" size={16} color={colors.textSecondary} />
          )}
        </TouchableOpacity>
      }
    />
  );
}

const styles = StyleSheet.create({
  cover: { width: 32, height: 48, borderRadius: 6, overflow: "hidden", alignItems: "center", justifyContent: "center" },
});
