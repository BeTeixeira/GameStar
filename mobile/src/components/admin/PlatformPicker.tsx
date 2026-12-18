import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { PLATFORM_GROUPS } from "../../data/plataformas";

type Props = {
  platforms: string[];
  onChange: (platforms: string[]) => void;
};

// Plataformas do jogo no cadastro (src/data/plataformas.ts). Marque todas em que o jogo
// está: é o que o filtro do catálogo usa. A importação do IGDB já marca sozinha.
export default function PlatformPicker({ platforms, onChange }: Props) {
  const { colors } = useAppTheme();

  const toggle = (code: string) =>
    onChange(platforms.includes(code) ? platforms.filter((p) => p !== code) : [...platforms, code]);

  return (
    <View style={s.box}>
      {/* TEXTO EDITÁVEL */}
      <Text style={[s.label, { color: colors.textSecondary }]}>Plataformas ({platforms.length})</Text>
      {PLATFORM_GROUPS.map((group) => (
        <View key={group.code} style={s.group}>
          <View style={s.groupTitle}>
            <Ionicons name={group.icon} size={13} color={colors.textSecondary} />
            <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 11, color: colors.textSecondary }}>
              {group.name}
            </Text>
          </View>
          <View style={s.wrap}>
            {group.platforms.map((platform) => {
              const on = platforms.includes(platform.code);
              return (
                <TouchableOpacity
                  key={platform.code}
                  onPress={() => toggle(platform.code)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={[
                    s.chip,
                    { backgroundColor: on ? colors.pillActive : colors.pillInactive, borderColor: colors.cardBorder },
                  ]}
                >
                  {on && <Ionicons name="checkmark" size={12} color={colors.pillTextActive} />}
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[s.chipText, { color: on ? colors.pillTextActive : colors.pillTextInactive }]}
                  >
                    {platform.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  box: { marginBottom: 12 },
  label: { fontSize: 12, marginBottom: 6 },
  group: { marginBottom: 8 },
  groupTitle: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 4 },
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
