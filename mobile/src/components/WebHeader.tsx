import React, { useCallback, useEffect, useMemo, useState } from "react";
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
import { useGames } from "../context/GamesContext";
import { searchGames } from "../utils/gameSearch";
import { Game } from "../types";

// Quantos jogos a lista suspensa da busca mostra
const SUGGESTIONS = 8;

// ============================================================
// CABEÇALHO DO SITE — só no navegador em tela larga (tablet e computador).
// Substitui a TopBar (em cima) e as abas de baixo (BottomTabs) do app:
//   logo GameStar | atalhos em texto (mesma lista das abas, navTabs.ts) | busca, sino e avatar.
// A busca mostra uma lista suspensa com os jogos encontrados enquanto a pessoa digita
// (a página de trás continua como está). Enter ou "Ver todos" leva ao catálogo com ?busca=...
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

  const { games } = useGames();
  const [open, setOpen] = useState(false);
  const results = useMemo(() => (query.trim() ? searchGames(games, query) : []), [games, query]);

  const changeQuery = (text: string) => {
    setQuery(text);
    setOpen(true);
    // Limpou a busca na página de resultados: volta o catálogo normal
    if (!text && onSearchPage && params.busca) router.setParams({ busca: undefined });
  };
  const submit = () => {
    if (!searchPath) return;
    setOpen(false);
    router.replace({ pathname: searchPath as never, params: query ? { busca: query } : {} });
  };
  const openGame = (game: Game) => {
    setOpen(false);
    setQuery("");
    router.push(`/jogo/${game.id}`);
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
              onFocus={() => setOpen(true)}
              // fecha depois de um instante, para o clique num resultado ainda funcionar
              onBlur={() => setTimeout(() => setOpen(false), 180)}
              onKeyPress={(e) => {
                if (e.nativeEvent.key === "Escape") setOpen(false);
              }}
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

            {/* LISTA SUSPENSA — jogos encontrados, sem sair da página */}
            {open && query.trim().length > 0 && (
              <View style={[styles.dropdown, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                {results.length === 0 ? (
                  // TEXTO EDITÁVEL
                  <Text style={[styles.dropdownEmpty, { color: colors.textSecondary }]}>Nenhum jogo encontrado.</Text>
                ) : (
                  results.slice(0, SUGGESTIONS).map((game) => (
                    <Pressable key={game.id} onPress={() => openGame(game)} accessibilityRole="link">
                      {({ hovered }: WebPressState) => (
                        <View style={[styles.result, hovered && { backgroundColor: colors.cardBorder }]}>
                          <View style={[styles.resultCover, { backgroundColor: colors.inputBackground }]}>
                            {game.image && <Image source={game.image} style={StyleSheet.absoluteFill} contentFit="cover" />}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.resultTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                              {game.title}
                            </Text>
                            <Text style={[styles.resultMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                              {[game.category || game.genre, game.year].filter(Boolean).join(" · ")}
                            </Text>
                          </View>
                        </View>
                      )}
                    </Pressable>
                  ))
                )}
                {results.length > SUGGESTIONS && (
                  <Pressable onPress={submit} accessibilityRole="button">
                    {({ hovered }: WebPressState) => (
                      <Text style={[styles.seeAll, { color: colors.accent, borderColor: colors.cardBorder }, hovered && { textDecorationLine: "underline" }]}>
                        {/* TEXTO EDITÁVEL */}
                        Ver todos os {results.length} resultados
                      </Text>
                    )}
                  </Pressable>
                )}
              </View>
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
    // por cima da página, para a lista suspensa da busca aparecer sobre o conteúdo
    zIndex: 50,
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
  dropdown: {
    position: "absolute",
    top: 44,
    left: 0,
    right: 0,
    minWidth: 340,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 6,
    zIndex: 60,
    boxShadow: "0 12px 32px rgba(0,0,0,0.5)",
  } as object,
  dropdownEmpty: { fontSize: 13, paddingHorizontal: 14, paddingVertical: 10 },
  result: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 10, paddingVertical: 6 },
  resultCover: { width: 34, height: 46, borderRadius: 5, overflow: "hidden" },
  resultTitle: { fontSize: 14, fontWeight: "600" },
  resultMeta: { fontSize: 12 },
  seeAll: { fontSize: 13, fontWeight: "700", paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6, borderTopWidth: 1, marginTop: 4 },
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
