import React, { useCallback, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Href, useFocusEffect, usePathname, useRouter } from "expo-router";
import { useAppTheme } from "../theme/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { tabsFor } from "./navTabs";
import { useIsWide } from "../utils/useLayout";

// ============================================================
// BARRA DE ABAS (parte de baixo da tela) — para todos os tipos de conta.
// As listas de abas ficam em navTabs.ts (as mesmas do cabeçalho do site).
// No site em tela larga esta barra some: o WebHeader mostra os atalhos no topo.
// ============================================================

export default function BottomTabs() {
  const { colors } = useAppTheme();
  const { isAdmin, isModerator, isExpert, canModerate } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [pendingReports, setPendingReports] = useState(0);

  // contador da aba Moderação: GET /moderation/reports/pending-count, atualizado ao focar a tela
  useFocusEffect(
    useCallback(() => {
      if (!canModerate) return;
      api
        .get<{ count: number }>("/api/v1/moderation/reports/pending-count")
        .then((r) => setPendingReports(r.count))
        .catch(() => {});
    }, [canModerate])
  );

  const tabs = tabsFor({ isAdmin, isModerator, isExpert });
  const wide = useIsWide();

  if (wide) return null;

  return (
    <View style={[styles.bar, { backgroundColor: colors.headerBackground, borderColor: colors.cardBorder }]}>
      {tabs.map((tab) => {
        const active = tab.active(pathname);
        const badge = tab.label === "Moderação" ? pendingReports : tab.badge;
        const color = active ? colors.textPrimary : colors.textSecondary;
        return (
          <TouchableOpacity
            key={tab.label}
            style={styles.tab}
            onPress={() => !active && router.replace(tab.path as Href)}
            activeOpacity={0.7}
          >
            <View>
              <Ionicons name={tab.icon} size={20} color={active ? colors.accent : colors.textSecondary} />
              {!!badge && (
                <View style={[styles.badge, { backgroundColor: colors.danger }]}>
                  <Text style={styles.badgeText}>{badge}</Text>
                </View>
              )}
            </View>
            <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 10, paddingVertical: 1, color, fontWeight: active ? "700" : "400", marginTop: 1 }}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", borderTopWidth: 1, paddingTop: 6, paddingBottom: 8 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center" },
  badge: {
    position: "absolute",
    top: -4,
    right: -9,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: { color: "#FFFFFF", fontSize: 8, fontWeight: "700" },
});
