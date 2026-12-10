import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useAppTheme } from "../theme/ThemeContext";
import Avatar from "./Avatar";
import { ImageCrop } from "../types";

type Props = {
  username: string;
  avatarUrl?: string | null; // caminho da foto vindo da API; sem foto: iniciais
  avatarCrop?: ImageCrop | null;
  info: string; // TEXTO — subtítulo (ex: "Amigos desde 30/09/2026")
  onPressName?: () => void; // toque no nome abre o perfil
  actions?: React.ReactNode; // botões à direita (aceitar, recusar, remover...)
};

export default function FriendCard({ username, avatarUrl, avatarCrop, info, onPressName, actions }: Props) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      <Avatar avatarUrl={avatarUrl ?? null} crop={avatarCrop} name={username} size={36} />

      <View style={{ flex: 1 }}>
        <TouchableOpacity disabled={!onPressName} onPress={onPressName} hitSlop={6} style={{ alignSelf: "flex-start" }}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
            {username}
          </Text>
        </TouchableOpacity>
        <Text style={[styles.info, { color: colors.textSecondary }]} numberOfLines={1}>
          {info}
        </Text>
      </View>

      {actions && <View style={styles.actions}>{actions}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  name: { fontSize: 13, fontWeight: "600" },
  info: { fontSize: 11, marginTop: 2 },
  actions: { flexDirection: "row", alignItems: "center", gap: 14 },
});
