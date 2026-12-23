import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { Game } from "../types";
import { WebPressState } from "../utils/useLayout";

type Props = {
  game: Game;
  inList: boolean; // ✓ roxo no canto: o jogo está na lista do usuário
  myRating?: number; // nota que o usuário deu (1–5), se avaliou
  onPress: () => void;
  // Catálogo: com isto, o canto mostra um "+" (ao passar o mouse) que coloca o jogo em "Quero jogar"
  onAdd?: () => void;
  // Largura fixa (prateleira que rola para o lado). Sem ela, as capas dividem a linha.
  width?: number;
};

// Capa de prateleira do site (catálogo e "Em destaque" do perfil): capa 2:3 com o
// título embaixo. A largura vem do pai (as capas dividem a linha por igual).
export default function ShelfCover({ game, inList, myRating, onPress, onAdd, width }: Props) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      style={width != null ? { width } : styles.item}
      accessibilityRole="link"
      accessibilityLabel={game.title}
    >
      {({ hovered }: WebPressState) => (
        <>
          <View
            style={[
              styles.cover,
              { backgroundColor: colors.card, borderColor: hovered ? colors.accent : colors.cardBorder },
              hovered && styles.lift,
            ]}
          >
            {game.image ? (
              <Image source={game.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
            ) : (
              <Ionicons name="image-outline" size={26} color={colors.textSecondary} />
            )}
            {inList ? (
              <View style={[styles.check, { backgroundColor: colors.accent }]}>
                <Ionicons name="checkmark" size={12} color={colors.onAccent} />
              </View>
            ) : (
              onAdd &&
              hovered && (
                // "+": coloca em "Quero jogar" sem abrir o jogo. Só aparece com o mouse em
                // cima da capa, para as prateleiras ficarem limpas
                <Pressable
                  onPress={onAdd}
                  hitSlop={6}
                  style={styles.checkSpot}
                  accessibilityRole="button"
                  accessibilityLabel={`Colocar ${game.title} em Quero jogar`}
                >
                  {({ hovered: addHovered }: WebPressState) => (
                    <View
                      style={[
                        styles.check,
                        styles.add,
                        { backgroundColor: addHovered ? colors.accent : "rgba(0,0,0,0.65)", borderColor: colors.accent },
                      ]}
                    >
                      <Ionicons name="add" size={15} color={addHovered ? colors.onAccent : "#FFFFFF"} />
                    </View>
                  )}
                </Pressable>
              )
            )}
            {myRating != null && (
              <View style={styles.rating}>
                <Ionicons name="star" size={11} color={colors.star} />
                <Text style={styles.ratingText}>{myRating}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {game.title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: { flex: 1, minWidth: 0 },
  cover: {
    width: "100%",
    aspectRatio: 2 / 3,
    borderRadius: 8,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  lift: { transform: [{ translateY: -3 }] },
  check: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  // o "+" é um botão: ocupa o mesmo canto do ✓ (o estilo check já é absoluto)
  checkSpot: { position: "absolute", top: 0, right: 0, width: 36, height: 36 },
  add: { width: 24, height: 24, borderRadius: 12, borderWidth: 1 },
  rating: {
    position: "absolute",
    left: 7,
    bottom: 7,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  ratingText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  title: { fontSize: 13, fontWeight: "600", marginTop: 7 },
});
