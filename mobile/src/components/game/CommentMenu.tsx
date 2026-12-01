import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";

// Menu "⋯" de um comentário: lista de ações que sobe da parte de baixo da tela.
export type CommentMenuOption = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  danger?: boolean;
  onPress: () => void;
};

type Props = {
  visible: boolean;
  options: CommentMenuOption[];
  onClose: () => void;
};

export default function CommentMenu({ visible, options, onClose }: Props) {
  const { colors } = useAppTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose} accessibilityLabel="Fechar menu">
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          {options.map((option) => (
            <TouchableOpacity
              key={option.label}
              onPress={() => {
                onClose();
                option.onPress();
              }}
              style={styles.option}
              accessibilityRole="button"
            >
              <Ionicons name={option.icon} size={20} color={option.danger ? colors.danger : colors.textPrimary} />
              <Text style={{ fontSize: 15, color: option.danger ? colors.danger : colors.textPrimary }}>{option.label}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={onClose} style={[styles.option, styles.cancel, { borderColor: colors.cardBorder }]}>
            {/* TEXTO EDITÁVEL */}
            <Text style={{ fontSize: 15, color: colors.textSecondary, flex: 1, textAlign: "center" }}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 16 },
  option: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 48 },
  cancel: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 4 },
});
