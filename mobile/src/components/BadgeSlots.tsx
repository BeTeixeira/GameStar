import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { Slots } from "../context/BadgesContext";
import { BADGES } from "../data/badges";
import BadgeImage from "./BadgeImage";
import { useIsWide } from "../utils/useLayout";

// Site em tela larga: espaços menores e todos numa linha só (no celular, 2 linhas de 3)
const WIDE_SLOT = 112;

type Props = {
  slots: Slots;
  onRemove?: (index: number) => void; // se não vier, os espaços ficam só para exibição (ex: no Perfil)
  onPressSlot?: (index: number) => void;
};

// Os 6 espaços de badges do perfil (2 linhas de 3). Vazio = tracejado "Espaço livre".
export default function BadgeSlots({ slots, onRemove, onPressSlot }: Props) {
  const { colors } = useAppTheme();
  const wide = useIsWide();
  return (
    <View style={[styles.row, wide && styles.rowWide]}>
      {slots.map((id, i) => {
        const badge = id ? BADGES.find((b) => b.id === id) : null;
        return (
          <TouchableOpacity
            key={i}
            activeOpacity={0.8}
            disabled={!onPressSlot}
            onPress={() => onPressSlot?.(i)}
            style={[styles.slot, wide && styles.slotWide, { backgroundColor: colors.inputBackground, borderColor: colors.cardBorder }]}
            accessibilityLabel={badge ? badge.name : "Espaço livre"}
          >
            {badge ? (
              <>
                <BadgeImage id={badge.id} size={wide ? 70 : 62} />
                {onRemove && (
                  <TouchableOpacity
                    onPress={() => onRemove(i)}
                    hitSlop={8}
                    accessibilityLabel={`Remover ${badge.name}`}
                    style={[styles.remove, { backgroundColor: colors.cardBorder, borderColor: colors.card }]}
                  >
                    <Ionicons name="close" size={12} color={colors.textPrimary} />
                  </TouchableOpacity>
                )}
              </>
            ) : (
              <Text style={[styles.empty, { color: colors.textSecondary }]}>Espaço{"\n"}livre</Text>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  slot: { width: "31%", aspectRatio: 1, borderRadius: 16, borderWidth: 1.5, borderStyle: "dashed", alignItems: "center", justifyContent: "center" },
  // Site: as 6 casas sempre na mesma linha, dividindo a largura (no máximo 112 px cada)
  rowWide: { flexWrap: "nowrap", justifyContent: "flex-start", gap: 12 },
  slotWide: { width: undefined, flex: 1, maxWidth: WIDE_SLOT, aspectRatio: 1 },
  empty: { fontSize: 11, textAlign: "center", lineHeight: 15 },
  remove: { position: "absolute", top: -8, right: -8, width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
