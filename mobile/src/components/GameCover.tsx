import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { useAppTheme } from "../theme/ThemeContext";

// Capa da página do jogo. As capas da Steam são verticais (2:3): a imagem
// aparece inteira, centralizada, sobre um fundo desfocado da própria capa.
// "contain" garante que capas em outro formato também não sejam cortadas.
const COVER_WIDTH = 200;
const HEIGHT = COVER_WIDTH * 1.5;

type Props = { image: { uri: string } | null };

export default function GameCover({ image }: Props) {
  const { colors } = useAppTheme();

  if (!image) {
    return (
      <View style={[styles.frame, styles.placeholder, { backgroundColor: colors.card }]}>
        {/* TEXTO EDITÁVEL */}
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Sem imagem</Text>
      </View>
    );
  }

  return (
    <View style={[styles.frame, { backgroundColor: colors.card }]}>
      <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={24} />
      <View style={[StyleSheet.absoluteFill, styles.dim]} />
      <Image source={image} style={styles.cover} contentFit="contain" transition={150} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    height: HEIGHT + 24,
    borderRadius: 10,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  placeholder: { height: 160 },
  dim: { backgroundColor: "rgba(0,0,0,0.35)" },
  cover: { width: COVER_WIDTH, height: HEIGHT, borderRadius: 8 },
});
