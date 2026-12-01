import React from "react";
import { ScrollView, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: Option<T>[];
  selected: T | undefined; // undefined = nenhum selecionado
  onSelect: (value: T) => void;
  // Espaço nas laterais da fileira (para chips que vão de ponta a ponta da tela):
  // o último chip rola até ficar inteiro, sem encostar na borda.
  sidePadding?: number;
};

// Usado na tela "Minha lista" (filtros) e no detalhe do jogo (status na lista)
// (COMPLETO / JOGANDO / JOGAR DEPOIS / AVALIADO / NÃO AVALIADO / NÃO GOSTEI).
// Para adicionar um novo filtro, basta incluir mais um item no array
// `options` passado pela tela que usa este componente.
export default function FilterPills<T extends string>({ options, selected, onSelect, sidePadding = 0 }: Props<T>) {
  const { colors } = useAppTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={[styles.row, { paddingHorizontal: sidePadding }]}
    >
      {options.map((opt) => {
        const active = opt.value === selected;
        return (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onSelect(opt.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[
              styles.pill,
              { backgroundColor: active ? colors.pillActive : colors.pillInactive, borderColor: colors.cardBorder },
            ]}
          >
            {/* selecionado: ✓ além da cor, para não depender só dela */}
            {active && <Ionicons name="checkmark" size={12} color={colors.pillTextActive} />}
            {/* Espaço no próprio texto (e não só no botão): algumas fontes do Android (ex.: Samsung)
                desenham Ç, Ã, g e p além da linha e o corte acontecia aí. A fonte do sistema
                pode crescer, mas no máximo 1,3x, para não estourar o botão. */}
            <Text
              maxFontSizeMultiplier={1.3}
              style={[styles.label, { color: active ? colors.pillTextActive : colors.pillTextInactive }]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // flexGrow 0: sem isso o ScrollView ocupa a altura toda e estica os chips.
  // flexShrink 0: sem isso a lista logo abaixo (flex: 1) espreme a fileira e
  // corta a parte de baixo dos chips.
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: { gap: 6, paddingBottom: 10, alignItems: "center" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: "center",
  },
  label: { fontSize: 11, paddingVertical: 2, includeFontPadding: true, textAlignVertical: "center" },
});
