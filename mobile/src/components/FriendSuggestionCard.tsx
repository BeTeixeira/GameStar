import React from "react";
import { Text, TouchableOpacity, StyleSheet } from "react-native";
import { useAppTheme } from "../theme/ThemeContext";
import { FriendSuggestion } from "../types";
import { suggestionReason } from "../utils/social";
import FriendCard from "./FriendCard";

// "Talvez você conheça": amigo de amigo (Adicionar) ou especialista (Seguir).
// done = já tocou; o botão muda de texto e não repete a ação.
type Props = {
  suggestion: FriendSuggestion;
  done: boolean;
  busy: boolean;
  onAction: () => void;
  onOpenProfile: () => void;
};

export default function FriendSuggestionCard({ suggestion, done, busy, onAction, onOpenProfile }: Props) {
  const { colors } = useAppTheme();
  const friend = suggestion.kind === "friend";
  // TEXTOS EDITÁVEIS
  const label = friend ? (done ? "Pedido enviado" : "Adicionar") : done ? "Seguindo" : "Seguir";
  return (
    <FriendCard
      username={suggestion.name}
      avatarUrl={suggestion.avatarUrl}
      avatarCrop={suggestion.avatarCrop}
      info={suggestionReason(suggestion)}
      onPressName={onOpenProfile}
      actions={
        <TouchableOpacity
          onPress={onAction}
          disabled={done || busy}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`${label} ${suggestion.name}`}
          style={[
            styles.button,
            { borderColor: colors.accent, backgroundColor: done ? "transparent" : colors.accent, opacity: busy ? 0.6 : 1 },
          ]}
        >
          <Text style={[styles.label, { color: done ? colors.accent : colors.onAccent }]} maxFontSizeMultiplier={1.3}>
            {label}
          </Text>
        </TouchableOpacity>
      }
    />
  );
}

const styles = StyleSheet.create({
  button: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 },
  label: { fontSize: 12, fontWeight: "700", paddingVertical: 1 },
});
