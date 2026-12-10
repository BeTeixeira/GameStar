import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import Screen from "../components/Screen";
import BackBar from "../components/BackBar";
import SectionCard from "../components/SectionCard";
import AvatarWithBorder from "../components/AvatarWithBorder";
import StyledName from "../components/StyledName";
import StoreCosmeticCard from "../components/StoreCosmeticCard";
import CosmeticSheet, { useIsEquipped } from "../components/CosmeticSheet";
import { useAppTheme } from "../theme/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { CosmeticKind, useCosmetics } from "../context/CosmeticsContext";
import { CosmeticItem, cosmeticItems } from "../data/cosmeticItems";

// PERSONALIZAR — rota "/personalizar" (aberta pelo perfil).
// Mostra só o que a pessoa já tem (grátis + resgatados) para trocar tema, borda e nome.
// O resto fica na Loja.

// TEXTO EDITÁVEL — títulos das seções
const SECTIONS: { kind: CosmeticKind; title: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { kind: "theme", title: "Tema do app", icon: "color-palette-outline" },
  { kind: "border", title: "Borda da foto", icon: "ellipse-outline" },
  { kind: "name", title: "Estilo do nome", icon: "text-outline" },
  // Combos fora por enquanto (veja STORE_SECTIONS em src/data/store.ts)
  // { kind: "combo", title: "Combos", icon: "sparkles-outline" },
];

export default function Personalizar() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { isOwned, loaded } = useCosmetics();
  const isEquipped = useIsEquipped();
  const [open, setOpen] = useState<CosmeticItem | null>(null);

  const mine = useMemo(
    () =>
      SECTIONS.map((section) => ({
        ...section,
        items: cosmeticItems(section.kind).filter((item) => isOwned(item.kind, item.id, item.tier)),
      })),
    [isOwned]
  );

  if (!user) return null;
  const name = user.displayName || user.username;

  return (
    <Screen>
      <BackBar title="Personalizar" fallback="/perfil" />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Como o perfil está agora */}
        <View style={[styles.preview, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <AvatarWithBorder avatarUrl={user.avatarUrl} crop={user.avatarCrop} name={name} size={84} borderId={user.borderId} />
          <StyledName text={name} styleId={user.nameStyleId} scale={0.55} style={styles.previewName} />
          {/* TEXTO EDITÁVEL */}
          <Text style={{ fontSize: 12, color: colors.textSecondary }}>Assim os outros veem o seu perfil</Text>
        </View>

        {mine.map((section) => (
          <SectionCard key={section.kind} title={`${section.title} (${section.items.length})`} icon={section.icon}>
            {section.items.length === 0 ? (
              // TEXTO EDITÁVEL
              <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                {loaded ? "Nenhum ainda. Resgate na loja." : "Carregando…"}
              </Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                {section.items.map((item) => (
                  <View key={item.id} style={styles.cell}>
                    <StoreCosmeticCard item={item} owned equipped={isEquipped(item)} onPress={() => setOpen(item)} />
                  </View>
                ))}
              </ScrollView>
            )}
          </SectionCard>
        ))}

        <TouchableOpacity
          onPress={() => router.push("/loja")}
          style={[styles.storeButton, { borderColor: colors.accent }]}
        >
          <Ionicons name="bag-handle-outline" size={15} color={colors.accent} />
          {/* TEXTO EDITÁVEL */}
          <Text style={{ fontSize: 13, color: colors.accent, fontWeight: "600" }}>Ver mais na loja</Text>
        </TouchableOpacity>
      </ScrollView>
      <CosmeticSheet item={open} onClose={() => setOpen(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32 },
  preview: { alignItems: "center", borderRadius: 18, borderWidth: 1, paddingTop: 48, paddingBottom: 16, marginBottom: 12, gap: 6 },
  previewName: { marginTop: 36, maxWidth: "90%" },
  row: { gap: 10 },
  cell: { width: 150 },
  storeButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderWidth: 1, borderRadius: 12, paddingVertical: 12, marginTop: 4 },
});
