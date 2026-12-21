import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Href, useFocusEffect, useGlobalSearchParams, usePathname, useRouter } from "expo-router";
import { useAppTheme } from "../theme/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationsContext";
import { api } from "../services/api";
import { tabsFor } from "./navTabs";
import Avatar from "./Avatar";
import { useLayout, WebPressState } from "../utils/useLayout";

// ============================================================
// CABEÇALHO DO SITE — só no navegador em tela larga (tablet e computador).
// Substitui a TopBar (em cima) e as abas de baixo (BottomTabs) do app:
//   logo GameStar | atalhos em texto (mesma lista das abas, navTabs.ts) | busca, sino e avatar.
// A busca leva ao catálogo com ?busca=..., que filtra a lista de jogos.
// ============================================================

export const WEB_HEADER_HEIGHT = 58;

export default function WebHeader() {
  const { colors } = useAppTheme();
  const { user, isAdmin, isModerator, isExpert, canModerate } = useAuth();
  const { unread } = useNotifications();
  const router = useRouter();
  const pathname = usePathname();
  const params = useGlobalSearchParams<{ busca?: string }>();
  const layout = useLayout();
  const [pendingReports, setPendingReports] = useState(0);

  const tabs = tabsFor({ isAdmin, isModerator, isExpert });
  // Admin não tem catálogo de busca; especialista busca no catálogo dele
  const searchPath = isAdmin ? null : isExpert ? "/especialista/catalogo" : "/";
  const onSearchPage = searchPath !== null && pathname === searchPath;
  const [query, setQuery] = useState(params.busca ?? "");

  // Volta o texto da busca quando a página muda (ex.: abriu um jogo e voltou)
  useEffect(() => {
    setQuery(onSearchPage ? (params.busca ?? "") : "");
  }, [onSearchPage, params.busca]);

  useFocusEffect(
    useCallback(() => {
      if (!canModerate) return;
      api
        .get<{ count: number }>("/api/v1/moderation/reports/pending-count")
        .then((r) => setPendingReports(r.count))
        .catch(() => {});
    }, [canModerate])
  );

  const changeQuery = (text: string) => {
    setQuery(text);
    // Na própria página do catálogo, a lista filtra enquanto a pessoa digita
    if (onSearchPage) router.setParams({ busca: text || undefined });
  };
  const submit = () => {
    if (!searchPath) return;
    router.replace({ pathname: searchPath as never, params: query ? { busca: query } : {} });
  };

  const go = (path: string) => {
    if (pathname !== path) router.replace(path as Href);
  };
  const home = isAdmin ? "/admin" : isExpert ? "/especialista" : "/";

  return (
    <View style={[styles.bar, { backgroundColor: colors.headerBackground, borderColor: colors.cardBorder }]}>
      {/* LOGO — leva à página inicial do tipo de conta */}
      <Pressable onPress={() => go(home)} style={styles.brand} accessibilityRole="link" accessibilityLabel="GameStar, página inicial">
        <Image source={require("../../assets/logo-gs.png")} style={styles.logo} contentFit="contain" />
        {/* TEXTO EDITÁVEL — nome do app, "Star" na cor de destaque */}
        <Text style={[styles.brandText, { color: colors.textPrimary }]}>
          Game<Text style={{ color: colors.accent }}>Star</Text>
        </Text>
      </Pressable>

      {/* ATALHOS — mesma lista das abas de baixo do app */}
      <View style={styles.links}>
        {tabs.map((tab) => {
          const active = tab.active(pathname);
          const badge = tab.label === "Moderação" ? pendingReports : tab.badge;
          return (
            <Pressable key={tab.label} onPress={() => go(tab.path)} accessibilityRole="link" style={styles.link}>
              {({ hovered }: WebPressState) => (
                <View style={styles.linkInner}>
                  <Text
                    style={[
                      styles.linkText,
                      {
                        color: active || hovered ? colors.textPrimary : colors.textSecondary,
                        fontWeight: active ? "700" : "500",
                      },
                    ]}
                  >
                    {tab.label}
                  </Text>
                  {!!badge && (
                    <View style={[styles.countPill, { backgroundColor: colors.danger }]}>
                      <Text style={styles.countText}>{badge}</Text>
                    </View>
                  )}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.right}>
        {/* BUSCA — vai para o catálogo filtrado */}
        {searchPath && (
          <View
            style={[
              styles.search,
              { backgroundColor: colors.card, borderColor: colors.cardBorder, width: layout === "desktop" ? 300 : 200 },
            ]}
          >
            <Ionicons name="search" size={15} color={colors.textSecondary} />
            <TextInput
              value={query}
              onChangeText={changeQuery}
              onSubmitEditing={submit}
              // TEXTO EDITÁVEL
              placeholder="Buscar jogos..."
              placeholderTextColor={colors.textSecondary}
              style={[styles.searchInput, { color: colors.textPrimary }]}
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="Buscar jogos"
            />
            {query.length > 0 && (
              <Pressable onPress={() => changeQuery("")} hitSlop={8} accessibilityLabel="Limpar busca">
                <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
              </Pressable>
            )}
          </View>
        )}

        {/* SINO — avisos, com o contador de não lidos */}
        <Pressable onPress={() => go("/avisos")} hitSlop={8} accessibilityLabel="Avisos" style={styles.bell}>
          <Ionicons
            name="notifications-outline"
            size={21}
            color={pathname === "/avisos" ? colors.accent : colors.textPrimary}
          />
          {unread > 0 && (
            <View style={[styles.bellBadge, { backgroundColor: colors.danger }]}>
              <Text style={styles.countText}>{unread > 99 ? "99+" : unread}</Text>
            </View>
          )}
        </Pressable>

        {/* AVATAR — abre o perfil */}
        {user && (
          <Pressable onPress={() => go("/perfil")} accessibilityLabel="Meu perfil">
            <Avatar
              avatarUrl={user.avatarUrl}
              crop={user.avatarCrop}
              name={user.username}
              size={32}
              borderColor={pathname === "/perfil" ? colors.accent : undefined}
            />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: WEB_HEADER_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    gap: 24,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 30, height: 30 },
  brandText: { fontSize: 19, fontWeight: "800" },
  links: { flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 1 },
  link: { paddingHorizontal: 9, paddingVertical: 6 },
  linkInner: { flexDirection: "row", alignItems: "center", gap: 5 },
  linkText: { fontSize: 15 },
  right: { flexDirection: "row", alignItems: "center", gap: 18, marginLeft: "auto" },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 38,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 0, outlineStyle: "none" } as object,
  bell: { padding: 2 },
  bellBadge: {
    position: "absolute",
    top: -4,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  countPill: { minWidth: 16, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  countText: { color: "#FFFFFF", fontSize: 9, fontWeight: "700" },
});
