import React, { useEffect, useMemo, useState } from "react";
import { FlatList, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { useIsWide } from "../utils/useLayout";
import { useGames } from "../context/GamesContext";
import { useLibrary } from "../context/LibraryContext";
import { Game } from "../types";
import AccentButton from "./AccentButton";
import { MAX_FEATURED } from "./FeaturedGames";

type Props = {
  visible: boolean;
  initial: string[];
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSave: (gameIds: string[]) => void;
};

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

// EDITAR FAVORITOS — casas 1º a 6º; "x" tira; setas mudam a ordem.
// A busca mostra primeiro os jogos da sua lista; digitando, procura no catálogo inteiro.
export default function FeaturedPicker({ visible, initial, saving, error, onCancel, onSave }: Props) {
  const { colors } = useAppTheme();
  // Site em tela larga: conteúdo numa coluna central e as 6 casas numa linha só (menores),
  // para sobrar espaço para a busca e a lista de jogos
  const wide = useIsWide();
  const { games, getGame } = useGames();
  const { statuses } = useLibrary();
  const [picked, setPicked] = useState<string[]>(initial);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (visible) {
      setPicked(initial);
      setQuery("");
    }
  }, [visible, initial]);

  const results: Game[] = useMemo(() => {
    const q = normalize(query.trim());
    const pool = q ? games.filter((g) => normalize(g.title).includes(q)) : games.filter((g) => statuses[g.id]);
    return pool.filter((g) => !picked.includes(g.id)).slice(0, 50);
  }, [query, games, statuses, picked]);

  const full = picked.length >= MAX_FEATURED;
  const move = (index: number, delta: number) => {
    const next = [...picked];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    setPicked(next);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel}>
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={[styles.column, wide && styles.columnWide]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onCancel} hitSlop={8}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          {/* TEXTO EDITÁVEL */}
          <Text style={[styles.title, { color: colors.textPrimary }]}>Jogos favoritos</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* CASAS 1º A 6º */}
        <View style={[styles.slots, wide && styles.slotsWide]}>
          {Array.from({ length: MAX_FEATURED }, (_, index) => {
            const game = picked[index] ? getGame(picked[index]) : undefined;
            return (
              <View key={index} style={[styles.slot, wide && styles.slotWide, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <Text style={[styles.position, { color: colors.star }]}>{index + 1}º</Text>
                <View style={[styles.slotCover, { backgroundColor: colors.inputBackground }]}>
                  {game?.image ? (
                    <Image source={game.image} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : (
                    <Ionicons name={game ? "game-controller-outline" : "add"} size={20} color={colors.textSecondary} />
                  )}
                </View>
                <Text numberOfLines={2} style={[styles.slotName, { color: game ? colors.textPrimary : colors.textSecondary }]}>
                  {/* TEXTO EDITÁVEL */}
                  {game?.title ?? "Vazio"}
                </Text>
                {game && (
                  <View style={styles.slotActions}>
                    <TouchableOpacity disabled={index === 0} onPress={() => move(index, -1)} hitSlop={6}>
                      <Ionicons name="chevron-back" size={16} color={index === 0 ? colors.cardBorder : colors.accent} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setPicked(picked.filter((id) => id !== game.id))} hitSlop={6}>
                      <Ionicons name="close-circle" size={18} color={colors.danger} />
                    </TouchableOpacity>
                    <TouchableOpacity disabled={index === picked.length - 1} onPress={() => move(index, 1)} hitSlop={6}>
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={index === picked.length - 1 ? colors.cardBorder : colors.accent}
                      />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        <TextInput
          value={query}
          onChangeText={setQuery}
          // TEXTO EDITÁVEL
          placeholder="Buscar no catálogo"
          placeholderTextColor={colors.textSecondary}
          style={[styles.search, { backgroundColor: colors.inputBackground, borderColor: colors.cardBorder, color: colors.textPrimary }]}
        />
        {/* TEXTO EDITÁVEL */}
        <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 6 }}>
          {full ? `As ${MAX_FEATURED} casas estão cheias: tire um jogo para trocar.` : query ? "Resultados do catálogo" : "Jogos da sua lista"}
        </Text>

        <FlatList
          style={{ flex: 1 }}
          data={results}
          keyExtractor={(game) => game.id}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>
              {query ? "Nenhum jogo encontrado." : "Sua lista está vazia. Busque no catálogo."}
            </Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              disabled={full}
              onPress={() => setPicked([...picked, item.id])}
              style={[styles.result, { borderColor: colors.cardBorder, opacity: full ? 0.5 : 1 }]}
            >
              <View style={[styles.resultCover, { backgroundColor: colors.inputBackground }]}>
                {item.image && <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" />}
              </View>
              <Text numberOfLines={1} style={{ flex: 1, fontSize: 13, color: colors.textPrimary }}>
                {item.title}
              </Text>
              <Ionicons name="add-circle-outline" size={20} color={colors.accent} />
            </TouchableOpacity>
          )}
        />

        {error && <Text style={{ fontSize: 12, color: colors.danger, marginBottom: 6 }}>{error}</Text>}
        <AccentButton label="Salvar favoritos" icon="checkmark" busy={saving} onPress={() => onSave(picked)} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 16, paddingTop: 40 },
  column: { flex: 1, width: "100%" },
  columnWide: { maxWidth: 760, alignSelf: "center", paddingTop: 8 },
  slotsWide: { flexWrap: "nowrap", columnGap: 10 },
  slotWide: { width: undefined, flex: 1 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  title: { fontSize: 17, fontWeight: "700" },
  // 6 casas em 2 linhas de 3
  slots: { flexDirection: "row", flexWrap: "wrap", columnGap: "3%", rowGap: 8, marginBottom: 14 },
  slot: { width: "31%", borderRadius: 12, borderWidth: 1, padding: 8, alignItems: "center", gap: 4 },
  position: { fontSize: 12, fontWeight: "800" },
  slotCover: { width: "70%", aspectRatio: 2 / 3, borderRadius: 8, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  slotName: { fontSize: 11, textAlign: "center", minHeight: 28 },
  slotActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  search: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, marginBottom: 8 },
  result: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1 },
  resultCover: { width: 30, height: 42, borderRadius: 5, overflow: "hidden" },
});
