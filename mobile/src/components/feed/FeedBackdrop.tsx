import React from "react";
import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";

// Fundo de cada tela do Feed: a própria capa do jogo, ampliada, desfocada e escurecida,
// cobrindo a tela inteira (o mesmo efeito da capa na página do jogo).
type Props = { coverUrl: string | null };

export default function FeedBackdrop({ coverUrl }: Props) {
  if (!coverUrl) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={30} />
      <View style={[StyleSheet.absoluteFill, styles.dim]} />
    </View>
  );
}

const styles = StyleSheet.create({
  // escurece o bastante para o texto do comentário continuar legível
  dim: { backgroundColor: "rgba(11,7,24,0.72)" },
});
