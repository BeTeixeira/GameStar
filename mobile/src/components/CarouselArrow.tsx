import React from "react";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { WebPressState } from "../utils/useLayout";

type Props = {
  direction: "left" | "right";
  onPress: () => void;
  disabled?: boolean;
  size?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
};

// Botão redondo de seta ‹ › dos carrosséis do site (destaque, amigos e prateleiras).
export default function CarouselArrow({ direction, onPress, disabled = false, size = 38, label, style }: Props) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label ?? (direction === "left" ? "Anteriores" : "Próximos")}
      style={style}
    >
      {({ hovered }: WebPressState) => (
        <View
          style={[
            styles.button,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: hovered && !disabled ? colors.accent : colors.headerBackground + "E6",
              borderColor: colors.cardBorder,
              opacity: disabled ? 0.35 : 1,
            },
          ]}
        >
          <Ionicons
            name={direction === "left" ? "chevron-back" : "chevron-forward"}
            size={Math.round(size * 0.5)}
            color={hovered && !disabled ? colors.onAccent : colors.textPrimary}
          />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { borderWidth: 1, alignItems: "center", justifyContent: "center" },
});
