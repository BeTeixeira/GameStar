import React from "react";
import { StyleSheet, View } from "react-native";
import { useAppTheme } from "../theme/ThemeContext";
import { ApiGameFriendsSummary } from "../types";
import Avatar from "./Avatar";

type Props = {
  friends: ApiGameFriendsSummary["friends"];
  size?: number;
  max?: number;
};

// Avatares dos amigos lado a lado, um pouco sobrepostos (destaque do catálogo e
// cartão "Amigos que jogaram" do site).
export default function AvatarStack({ friends, size = 30, max = 5 }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      {friends.slice(0, max).map((f, i) => (
        <Avatar
          key={f.id}
          avatarUrl={f.avatar_url}
          crop={f.avatar_crop ?? null}
          name={f.display_name || f.username}
          size={size}
          borderColor={colors.card}
          style={{ marginLeft: i === 0 ? 0 : -size * 0.18 }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
});
