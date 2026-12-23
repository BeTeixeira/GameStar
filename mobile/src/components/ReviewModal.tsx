import React from "react";
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { Review } from "../types";

// Janela com o comentário inteiro (com título, prós e contras). Usada no Feed ("ver mais")
// e no cartão do especialista da página do jogo ("Ler análise").
type Props = { visible: boolean; review: Review; heading: string; onClose: () => void };

export default function ReviewModal({ visible, review, heading, onClose }: Props) {
  const { colors } = useAppTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.full, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <View style={styles.header}>
            <Text style={[styles.heading, { color: colors.textPrimary }]} numberOfLines={1}>
              {heading}
            </Text>
            <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Fechar">
              <Ionicons name="close" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <ScrollView>
            {!!review.title && <Text style={[styles.title, { color: colors.textPrimary }]}>{review.title}</Text>}
            <Text style={[styles.body, { color: colors.textPrimary }]}>{review.body}</Text>
            {!!review.pros && <Text style={[styles.extra, { color: colors.textSecondary }]}>+ {review.pros}</Text>}
            {!!review.cons && <Text style={[styles.extra, { color: colors.textSecondary }]}>− {review.cons}</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", padding: 16 },
  full: { borderWidth: 1, borderRadius: 14, padding: 16, maxHeight: "80%", gap: 10 },
  header: { flexDirection: "row", alignItems: "center", gap: 8 },
  heading: { fontSize: 14, fontWeight: "700", flex: 1 },
  title: { fontSize: 14, fontWeight: "700" },
  body: { fontSize: 15, lineHeight: 22 },
  extra: { fontSize: 13, marginTop: 8 },
});
