import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { CosmeticItem } from "../data/cosmeticItems";
import CosmeticPreview from "./CosmeticPreview";

type Props = {
  item: CosmeticItem;
  owned: boolean;
  equipped: boolean;
  onPress: () => void;
};

// Card de tema, borda, nome ou combo na Loja, com prévia ao vivo.
// Estados (TEXTO EDITÁVEL): "Resgatar", "Grátis", "Você tem" e "Equipado".
export default function StoreCosmeticCard({ item, owned, equipped, onPress }: Props) {
  const { colors } = useAppTheme();
  const action = equipped ? "Equipado" : !owned ? "Resgatar" : item.tier === "free" ? "Grátis" : "Você tem";

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${action}`}
      style={[styles.card, { backgroundColor: colors.card, borderColor: equipped ? colors.star : colors.cardBorder }]}
    >
      <CosmeticPreview kind={item.kind} id={item.id} />
      <Text numberOfLines={1} style={[styles.name, { color: colors.textPrimary }]}>
        {item.name}
      </Text>
      <Text numberOfLines={2} style={[styles.description, { color: colors.textSecondary }]}>
        {item.description}
      </Text>
      <View style={[styles.action, { backgroundColor: owned ? colors.cardBorder : colors.star }]}>
        {equipped && <Ionicons name="checkmark-circle" size={14} color={colors.star} style={{ marginRight: 4 }} />}
        {!owned && <Ionicons name="gift-outline" size={14} color="#1A1230" style={{ marginRight: 4 }} />}
        <Text maxFontSizeMultiplier={1.3} style={[styles.actionText, { color: owned ? colors.textPrimary : "#1A1230" }]}>
          {action}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 10 },
  name: { fontSize: 13, fontWeight: "700", marginTop: 10 },
  description: { fontSize: 11, lineHeight: 15, marginTop: 2, marginBottom: 10, minHeight: 30 },
  action: { flexDirection: "row", height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  actionText: { fontSize: 13, fontWeight: "700", paddingVertical: 1 },
});
