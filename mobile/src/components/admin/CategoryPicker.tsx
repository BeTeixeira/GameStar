import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import FilterPills from "../FilterPills";
import { CATEGORIES, MAX_STYLES } from "../../data/categorias";

type Props = {
  category: string; // "" = sem categoria
  styles: string[];
  onChange: (category: string, styles: string[]) => void;
};

const NONE = "__sem_categoria__";

// Categoria principal (uma) e até 3 estilos, da planilha de categorias (src/data/categorias.ts).
// Mostra os estilos da categoria escolhida; estilos de outra categoria que o jogo já tem
// continuam marcados e podem ser tirados.
export default function CategoryPicker({ category, styles: selected, onChange }: Props) {
  const { colors } = useAppTheme();
  const current = CATEGORIES.find((c) => c.name === category);
  const visible = [...(current?.styles ?? []), ...selected.filter((s) => !current?.styles.includes(s))];
  const full = selected.length >= MAX_STYLES;

  const selectCategory = (value: string) => onChange(value === NONE ? "" : value, value === NONE ? [] : selected);

  const toggleStyle = (style: string) => {
    if (selected.includes(style)) onChange(category, selected.filter((s) => s !== style));
    else if (!full) onChange(category, [...selected, style]);
  };

  return (
    <View style={s.box}>
      {/* TEXTOS EDITÁVEIS */}
      <Text style={[s.label, { color: colors.textSecondary }]}>Categoria</Text>
      <FilterPills<string>
        options={[
          { value: NONE, label: "NENHUMA" },
          ...CATEGORIES.map((c) => ({ value: c.name, label: c.name.toUpperCase() })),
        ]}
        selected={category || NONE}
        onSelect={selectCategory}
      />
      {!!category && (
        <>
          <Text style={[s.label, { color: colors.textSecondary }]}>
            Estilos ({selected.length}/{MAX_STYLES})
          </Text>
          <View style={s.wrap}>
            {visible.map((style) => {
              const on = selected.includes(style);
              const disabled = !on && full;
              return (
                <TouchableOpacity
                  key={style}
                  onPress={() => toggleStyle(style)}
                  disabled={disabled}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on, disabled }}
                  style={[
                    s.chip,
                    {
                      backgroundColor: on ? colors.pillActive : colors.pillInactive,
                      borderColor: colors.cardBorder,
                      opacity: disabled ? 0.4 : 1,
                    },
                  ]}
                >
                  {on && <Ionicons name="checkmark" size={12} color={colors.pillTextActive} />}
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[s.chipText, { color: on ? colors.pillTextActive : colors.pillTextInactive }]}
                  >
                    {style}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { marginBottom: 12 },
  label: { fontSize: 12, marginBottom: 6 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipText: { fontSize: 11, paddingVertical: 2 },
});
