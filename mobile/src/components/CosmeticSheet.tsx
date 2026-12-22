import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAppTheme } from "../theme/ThemeContext";
import { useIsWide } from "../utils/useLayout";
import { useCosmetics } from "../context/CosmeticsContext";
import { comboById, CosmeticItem, KIND_LABELS } from "../data/cosmeticItems";
import { TEST_PHASE_FREE } from "../data/store";
import CosmeticPreview from "./CosmeticPreview";
import AccentButton from "./AccentButton";

type Props = {
  item: CosmeticItem | null; // null = fechado
  onClose: () => void;
};

// Está equipado? Combo conta como equipado quando a borda e o nome dele estão no perfil.
export function useIsEquipped() {
  const { equipped } = useCosmetics();
  return (item: CosmeticItem) => {
    if (item.kind === "theme") return (equipped.theme_id ?? "uv") === item.id;
    if (item.kind === "border") return equipped.border_id === item.id;
    if (item.kind === "name") return (equipped.name_style_id ?? "padrao") === item.id;
    const combo = comboById(item.id);
    return !!combo && equipped.border_id === combo.borderId && equipped.name_style_id === combo.nameStyleId;
  };
}

// Pop-up de um item: prévia grande, resgatar (grátis na fase de testes) e equipar ou tirar.
export default function CosmeticSheet({ item, onClose }: Props) {
  const { colors } = useAppTheme();
  const wide = useIsWide();
  const { isOwned, redeem, equip } = useCosmetics();
  const isEquipped = useIsEquipped();
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => setMessage(null), [item?.kind, item?.id]);

  if (!item) return null;
  const owned = isOwned(item.kind, item.id, item.tier);
  const equipped = isEquipped(item);

  async function run(action: () => Promise<void>, success: string) {
    setWorking(true);
    setMessage(null);
    try {
      await action();
      setMessage({ ok: true, text: success });
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : "Não foi possível concluir." });
    } finally {
      setWorking(false);
    }
  }

  function changes(on: boolean) {
    if (!item) return {};
    switch (item.kind) {
      case "theme":
        return { theme_id: on ? item.id : null };
      case "border":
        return { border_id: on ? item.id : null };
      case "name":
        return { name_style_id: on ? item.id : null };
      case "combo": {
        const combo = comboById(item.id);
        return { border_id: on ? combo?.borderId ?? null : null, name_style_id: on ? combo?.nameStyleId ?? null : null };
      }
    }
  }

  // TEXTOS EDITÁVEIS
  const price = item.tier === "free" ? "Grátis" : TEST_PHASE_FREE ? "Grátis na fase de testes" : "Loja";
  const isDefault = (item.kind === "theme" && item.id === "uv") || (item.kind === "name" && item.id === "padrao");

  return (
    <Modal visible transparent animationType={wide ? "fade" : "slide"} onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Fechar" />
      <View style={[styles.sheet, wide && styles.sheetWide, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={[styles.grabber, { backgroundColor: colors.accent }]} />
        <CosmeticPreview kind={item.kind} id={item.id} large />

        <Text style={[styles.name, { color: colors.textPrimary }]}>{item.name}</Text>
        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
          {KIND_LABELS[item.kind]} · {item.description}
        </Text>
        <Text style={{ fontSize: 13, fontWeight: "700", color: colors.star, marginTop: 8 }}>{price}</Text>

        {message && (
          <Text style={{ fontSize: 12, marginTop: 10, color: message.ok ? colors.success : colors.danger }}>{message.text}</Text>
        )}

        <View style={styles.actions}>
          {!owned ? (
            <AccentButton
              label="Resgatar grátis"
              icon="gift-outline"
              busy={working}
              onPress={() => run(() => redeem(item.kind, item.id), "Resgatado! Agora é só equipar.")}
            />
          ) : equipped ? (
            !isDefault && (
              <TouchableOpacity
                disabled={working}
                onPress={() => run(() => equip(changes(false)), "Pronto: voltou ao padrão.")}
                style={[styles.outline, { borderColor: colors.cardBorder }]}
              >
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors.textPrimary }}>Tirar do perfil</Text>
              </TouchableOpacity>
            )
          ) : (
            <AccentButton
              label="Equipar"
              icon="color-wand-outline"
              busy={working}
              onPress={() => run(() => equip(changes(true)), "Equipado no seu perfil.")}
            />
          )}
          <TouchableOpacity onPress={onClose} style={styles.close} hitSlop={8}>
            <Text style={{ fontSize: 13, color: colors.textSecondary }}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 18, paddingBottom: 28 },
  // Site em tela larga: caixa quadrada e menor, centralizada na parte de baixo da tela
  sheetWide: { width: 460, maxWidth: "100%", alignSelf: "center", borderRadius: 18, borderBottomWidth: 1, marginBottom: 24 },
  grabber: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, marginBottom: 14, opacity: 0.6 },
  name: { fontSize: 20, fontWeight: "800", marginTop: 14 },
  actions: { marginTop: 18, gap: 10 },
  outline: { borderWidth: 1, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  close: { alignSelf: "center", paddingVertical: 6 },
});
