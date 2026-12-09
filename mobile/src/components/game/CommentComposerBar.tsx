import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import Avatar from "../Avatar";
import { ImageCrop } from "../../types";

// Barra fixa no rodapé da página do jogo (acima das abas de baixo): toca e abre a
// janela de escrita. Quem já comentou vê "Editar seu comentário".
type Props = {
  avatarUrl: string | null;
  avatarCrop?: ImageCrop | null;
  name: string;
  label: string;
  onPress: () => void;
};

export default function CommentComposerBar({ avatarUrl, avatarCrop, name, label, onPress }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.bar, { backgroundColor: colors.headerBackground, borderColor: colors.cardBorder }]}>
      <Avatar avatarUrl={avatarUrl} crop={avatarCrop} name={name} size={32} />
      <TouchableOpacity
        onPress={onPress}
        style={[styles.field, { backgroundColor: colors.inputBackground, borderColor: colors.cardBorder }]}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Text style={{ color: colors.textSecondary, fontSize: 14, flex: 1 }} numberOfLines={1}>
          {label}
        </Text>
        <Ionicons name="send" size={18} color={colors.accent} accessibilityLabel="Enviar" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth },
  field: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 22, paddingHorizontal: 14, minHeight: 44 },
});
