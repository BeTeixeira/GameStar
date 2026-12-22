import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useAppTheme } from "../theme/ThemeContext";

type Props = {
  // Quantidade de estrelinhas (mais = céu mais cheio)
  count?: number;
};

// ============================================================
// CÉU DE ESTRELAS DESENHADO (sem imagem): aparece na hora, sem esperar download,
// e acompanha o tema (o brilho de fundo usa a cor de destaque do tema).
// Usado atrás do feed e da página inicial do site, e por baixo da imagem do login
// (enquanto a imagem carrega, as estrelas já estão lá).
// As posições são fixas (sorteio com semente), para não "pularem" a cada render.
// ============================================================
export default function StarField({ count = 90 }: Props) {
  const { colors } = useAppTheme();
  const stars = useMemo(() => makeStars(count), [count]);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} pointerEvents="none">
      {/* Brilho suave da cor do tema, como uma nebulosa no canto */}
      <LinearGradient
        colors={[colors.accent + "40", colors.background + "00", colors.accent + "26"]}
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {stars.map((s, i) => (
        <View
          key={i}
          style={[
            styles.star,
            {
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              borderRadius: s.size / 2,
              opacity: s.opacity,
              // algumas estrelas puxam para a cor do tema
              backgroundColor: s.tinted ? colors.textSecondary : "#FFFFFF",
            },
          ]}
        />
      ))}
    </View>
  );
}

type Star = { x: number; y: number; size: number; opacity: number; tinted: boolean };

// Sorteio com semente fixa (mesmo céu sempre)
function makeStars(count: number): Star[] {
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: count }, () => {
    const big = rand() > 0.9;
    return {
      x: rand() * 100,
      y: rand() * 100,
      size: big ? 3 : rand() > 0.5 ? 2 : 1.5,
      opacity: 0.35 + rand() * 0.6,
      tinted: rand() > 0.7,
    };
  });
}

const styles = StyleSheet.create({
  star: { position: "absolute" },
});
