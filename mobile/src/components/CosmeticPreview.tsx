import React from "react";
import { StyleSheet, View } from "react-native";
import { CosmeticKind } from "../context/CosmeticsContext";
import { useAuth } from "../context/AuthContext";
import { useAppTheme } from "../theme/ThemeContext";
import { comboById } from "../data/cosmeticItems";
import ThemePreview from "./ThemePreview";
import AvatarWithBorder from "./AvatarWithBorder";
import StyledName from "./StyledName";

type Props = { kind: CosmeticKind; id: string; large?: boolean };

// Prévia ao vivo de um item, com a foto e o nome da própria pessoa.
export default function CosmeticPreview({ kind, id, large }: Props) {
  const { colors } = useAppTheme();
  const { user } = useAuth();
  const name = user?.displayName || user?.username || "Você";
  const height = large ? 200 : 112;
  const avatarSize = large ? 84 : 46;

  if (kind === "theme") return <ThemePreview themeId={id} height={height} />;

  const combo = kind === "combo" ? comboById(id) : undefined;
  const borderId = kind === "border" ? id : combo?.borderId ?? user?.borderId ?? null;
  const nameStyleId = kind === "name" ? id : combo?.nameStyleId ?? user?.nameStyleId ?? null;
  const showAvatar = kind !== "name";
  const showName = kind !== "border";

  return (
    <View style={[styles.box, { height, backgroundColor: colors.inputBackground }]}>
      {showAvatar && (
        <AvatarWithBorder
          avatarUrl={user?.avatarUrl ?? null}
          crop={user?.avatarCrop}
          name={name}
          size={avatarSize}
          borderId={borderId}
        />
      )}
      {showName && (
        <StyledName
          text={name}
          styleId={nameStyleId}
          scale={large ? 0.7 : 0.45}
          style={{ marginTop: showAvatar ? (large ? 34 : 18) : 0, maxWidth: "92%" }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 14, alignItems: "center", justifyContent: "center", overflow: "hidden", paddingHorizontal: 6 },
});
