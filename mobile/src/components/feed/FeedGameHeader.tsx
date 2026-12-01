import React from "react";
import { Text, TouchableOpacity, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";

// Capa (2:3) e nome do jogo no topo de cada tela do Feed. Tocar abre a página do jogo.
type Props = {
  title: string;
  coverUrl: string | null;
  coverHeight: number;
  onPress: () => void;
};

export default function FeedGameHeader({ title, coverUrl, coverHeight, onPress }: Props) {
  const { colors } = useAppTheme();

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={styles.wrapper} accessibilityLabel={`Abrir ${title}`}>
      <View
        style={[
          styles.cover,
          { height: coverHeight, width: (coverHeight * 2) / 3, backgroundColor: colors.card, borderColor: colors.cardBorder },
        ]}
      >
        {coverUrl ? (
          <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        ) : (
          <Ionicons name="image-outline" size={28} color={colors.textSecondary} />
        )}
      </View>
      <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: "center", gap: 8 },
  cover: { borderRadius: 10, borderWidth: 1, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  title: { fontSize: 15, fontWeight: "700", textAlign: "center", paddingHorizontal: 24 },
});
