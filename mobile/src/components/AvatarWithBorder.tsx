import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Image } from "expo-image";
import { ImageCrop } from "../types";
import { BORDER_IMAGES } from "../data/borderImages";
import Avatar from "./Avatar";

// Cada PNG de borda tem 300×290 e foi desenhado para uma foto de 124 px centrada em
// (150, 150). Aqui tudo é escalado a partir do tamanho da foto.
const BASE_AVATAR = 124;
const IMG_W = 300;
const IMG_H = 290;
const CENTER = 150;

type Props = {
  avatarUrl: string | null;
  name: string;
  size: number; // diâmetro da foto
  crop?: ImageCrop | null;
  borderId?: string | null; // null = foto sem borda (com o contorno simples de borderColor)
  borderColor?: string;
  style?: StyleProp<ViewStyle>;
};

// Foto de perfil com a borda escolhida na loja. O componente ocupa só o tamanho da foto:
// a borda (asas, chifres, coroa...) passa por fora e não empurra o resto da tela.
// Use em tamanhos grandes (perfil); em listas pequenas fica só a foto.
export default function AvatarWithBorder({ avatarUrl, name, size, crop, borderId, borderColor, style }: Props) {
  const frame = borderId ? BORDER_IMAGES[borderId] : undefined;
  if (!frame) {
    return <Avatar avatarUrl={avatarUrl} name={name} size={size} crop={crop} borderColor={borderColor} style={style} />;
  }
  const s = size / BASE_AVATAR;
  const offset = (CENTER - BASE_AVATAR / 2) * s;
  return (
    <View style={[{ width: size, height: size }, style]}>
      <Avatar avatarUrl={avatarUrl} name={name} size={size} crop={crop} />
      <Image
        source={frame}
        style={[styles.frame, { left: -offset, top: -offset, width: IMG_W * s, height: IMG_H * s }]}
        contentFit="contain"
        pointerEvents="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { position: "absolute" },
});
