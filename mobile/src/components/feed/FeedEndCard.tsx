import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";

// Aparece quando os comentários da rodada acabam; logo abaixo o Feed recomeça em outra ordem.
export default function FeedEndCard({ height }: { height: number }) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.page, { height }]}>
      <Ionicons name="checkmark-circle-outline" size={56} color={colors.accent} />
      {/* TEXTOS EDITÁVEIS */}
      <Text style={[styles.title, { color: colors.textPrimary }]}>Você viu tudo por enquanto</Text>
      <Text style={[styles.text, { color: colors.textSecondary }]}>
        Continue deslizando para ver os comentários de novo, em outra ordem.
      </Text>
      <Ionicons name="chevron-down" size={22} color={colors.textSecondary} style={{ marginTop: 12 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { alignItems: "center", justifyContent: "center", paddingHorizontal: 32, gap: 8 },
  title: { fontSize: 17, fontWeight: "700", textAlign: "center" },
  text: { fontSize: 13, textAlign: "center" },
});
