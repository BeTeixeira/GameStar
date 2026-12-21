import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useAppTheme } from "../theme/ThemeContext";
import { Game } from "../types";
import { heroCandidates } from "../utils/heroArt";

type Props = {
  game: Pick<Game, "steamAppId" | "screenshots" | "image">;
  // "bottom": escurece embaixo (página do jogo); "left": escurece à esquerda (destaque do catálogo)
  fade?: "bottom" | "left";
};

// ============================================================
// ARTE LARGA DO JOGO (site) — ocupa o espaço todo do pai (position absolute).
// Tenta a arte da Steam, depois a primeira foto; se nenhuma carregar, mostra a capa
// desfocada (o visual do topo do jogo no app). Veja src/utils/heroArt.ts.
// ============================================================
export default function HeroArt({ game, fade = "bottom" }: Props) {
  const { colors } = useAppTheme();
  const candidates = heroCandidates(game);
  const key = candidates.join("|");
  const [index, setIndex] = useState(0);

  // Outro jogo: recomeça pela primeira opção
  useEffect(() => setIndex(0), [key]);

  const uri = candidates[index];
  // Fundo escurecido: a cor do fundo do tema, transparente no topo/à direita
  const clear = colors.background + "00";
  const gradient =
    fade === "bottom"
      ? { colors: [clear, colors.background + "99", colors.background] as const, start: { x: 0, y: 0.35 }, end: { x: 0, y: 1 } }
      : { colors: [colors.background + "F2", colors.background + "80", clear] as const, start: { x: 0, y: 0 }, end: { x: 0.75, y: 0 } };

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.card }]} pointerEvents="none">
      {uri ? (
        <Image
          key={uri}
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="top"
          transition={200}
          onError={() => setIndex((i) => i + 1)}
        />
      ) : (
        game.image && <Image source={game.image} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={18} />
      )}
      <LinearGradient {...gradient} style={StyleSheet.absoluteFill} />
    </View>
  );
}
