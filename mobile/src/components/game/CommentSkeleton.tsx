import React, { useEffect, useRef } from "react";
import { Animated, View, StyleSheet } from "react-native";
import { useAppTheme } from "../../theme/ThemeContext";

// Card "fantasma" enquanto os comentários carregam (no lugar de um spinner solto).
export default function CommentSkeleton() {
  const { colors } = useAppTheme();
  const pulse = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const block = { backgroundColor: colors.cardBorder };
  return (
    <Animated.View
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder, opacity: pulse }]}
      accessibilityLabel="Carregando comentário"
    >
      <View style={styles.row}>
        <View style={[styles.avatar, block]} />
        <View style={{ flex: 1, gap: 6 }}>
          <View style={[styles.line, block, { width: "40%" }]} />
          <View style={[styles.line, block, { width: "25%" }]} />
        </View>
      </View>
      <View style={[styles.line, block, { width: "95%" }]} />
      <View style={[styles.line, block, { width: "80%" }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 10, marginHorizontal: 16, marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { width: 34, height: 34, borderRadius: 17 },
  line: { height: 10, borderRadius: 5 },
});
