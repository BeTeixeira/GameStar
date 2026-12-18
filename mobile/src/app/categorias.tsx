import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Animated, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Href, useLocalSearchParams, useRouter } from "expo-router";
import Screen from "../components/Screen";
import TopBar from "../components/TopBar";
import BottomTabs from "../components/BottomTabs";
import { useAppTheme } from "../theme/ThemeContext";
import { useGames } from "../context/GamesContext";
import { CATEGORIES } from "../data/categorias";
import { matchesPlatforms, PLATFORM_GROUPS, platformName } from "../data/plataformas";
import { matchesCategory } from "../components/CatalogScreen";

// ============================================================
// CATEGORIAS — aberta pelo botão "Categorias" do catálogo.
//   1) mostra as categorias principais (planilha em src/data/categorias.ts);
//   2) tocar numa categoria abre, logo abaixo dela, o painel com "Todos os jogos de ..."
//      e as subcategorias (estilos). Dá para marcar mais de uma subcategoria;
//   3) ao marcar algo, sobe a barra com Buscar e Cancelar. Só o Buscar aplica o filtro:
//      um toque sem querer não troca a lista.
// Antes das categorias fica a seção PLATAFORMAS, que funciona do mesmo jeito: PC, Console ou
// Celular abrem um painel com "Todos de ..." e as plataformas (Steam, Xbox, Switch...).
// Plataforma e categoria podem ser usadas juntas.
// O Buscar volta para o catálogo de onde veio (?origem=) com ?categoria=...&estilos=...
// e ?plataforma=...&plataformas=...
// ============================================================

const COLUMNS = 2;

function plural(n: number) {
  return `${n} ${n === 1 ? "jogo" : "jogos"}`;
}

export default function CategoriesScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { origem } = useLocalSearchParams<{ origem?: string }>();
  const { games } = useGames();
  const [open, setOpen] = useState<string | null>(null);
  // Seleção: null = nada marcado; [] = todos os jogos da categoria aberta; [...] = estilos
  const [picked, setPicked] = useState<string[] | null>(null);

  // Plataformas: grupo aberto e seleção (null = nada; [] = o grupo inteiro; [...] = plataformas)
  const [platformOpen, setPlatformOpen] = useState<string | null>(null);
  const [platformPicked, setPlatformPicked] = useState<string[] | null>(null);

  const platformCounts = useMemo(() => {
    const byPlatform = new Map<string, number>();
    const byGroup = new Map<string, number>();
    for (const g of games) {
      for (const p of g.platforms) byPlatform.set(p, (byPlatform.get(p) ?? 0) + 1);
      for (const group of PLATFORM_GROUPS)
        if (matchesPlatforms(g.platforms, group.code, [])) byGroup.set(group.code, (byGroup.get(group.code) ?? 0) + 1);
    }
    return { byPlatform, byGroup };
  }, [games]);

  const togglePlatformGroup = (code: string) => {
    setPlatformOpen((current) => (current === code ? null : code));
    setPlatformPicked(null);
  };
  const pickAllPlatforms = () => setPlatformPicked((p) => (p !== null && p.length === 0 ? null : []));
  const togglePlatform = (code: string) =>
    setPlatformPicked((p) => {
      const list = p ?? [];
      const next = list.includes(code) ? list.filter((x) => x !== code) : [...list, code];
      return next.length === 0 ? null : next;
    });

  const counts = useMemo(() => {
    const byCategory = new Map<string, number>();
    const byStyle = new Map<string, number>();
    for (const g of games) {
      if (!g.category) continue;
      byCategory.set(g.category, (byCategory.get(g.category) ?? 0) + 1);
      for (const s of g.styles) byStyle.set(`${g.category}|${s}`, (byStyle.get(`${g.category}|${s}`) ?? 0) + 1);
    }
    return { byCategory, byStyle };
  }, [games]);

  const toggleCategory = (name: string) => {
    setOpen((current) => (current === name ? null : name));
    setPicked(null);
  };

  const pickAll = () => setPicked((p) => (p !== null && p.length === 0 ? null : []));

  const toggleStyle = (style: string) =>
    setPicked((p) => {
      const list = p ?? [];
      const next = list.includes(style) ? list.filter((s) => s !== style) : [...list, style];
      return next.length === 0 ? null : next;
    });

  const resultCount = useMemo(
    () =>
      games.filter(
        (g) =>
          (!open || !picked || matchesCategory(g, open, picked)) &&
          (!platformOpen || !platformPicked || matchesPlatforms(g.platforms, platformOpen, platformPicked)),
      ).length,
    [games, open, picked, platformOpen, platformPicked],
  );

  const hasCategory = !!open && picked !== null;
  const hasPlatform = !!platformOpen && platformPicked !== null;

  const search = () => {
    if (!hasCategory && !hasPlatform) return;
    const pathname = (origem || "/") as "/";
    // Vazio limpa o filtro que o catálogo tinha antes
    router.navigate({
      pathname,
      params: {
        categoria: hasCategory ? open : "",
        estilos: hasCategory ? picked.join(",") : "",
        plataforma: hasPlatform ? platformOpen : "",
        plataformas: hasPlatform ? platformPicked.join(",") : "",
      },
    } as Href);
  };

  const cancel = () => {
    setPicked(null);
    setPlatformPicked(null);
  };

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));

  // Barra de Buscar/Cancelar sobe quando há algo marcado
  const slide = useRef(new Animated.Value(0)).current;
  const showBar = hasCategory || hasPlatform;
  useEffect(() => {
    Animated.timing(slide, { toValue: showBar ? 1 : 0, duration: 180, useNativeDriver: true }).start();
  }, [showBar, slide]);

  const rows: string[][] = [];
  const names = CATEGORIES.map((c) => c.name);
  for (let i = 0; i < names.length; i += COLUMNS) rows.push(names.slice(i, i + COLUMNS));

  const platformGroupName = PLATFORM_GROUPS.find((g) => g.code === platformOpen)?.name ?? "";
  const summary = [
    hasPlatform
      ? platformPicked.length === 0
        ? `Todos de ${platformGroupName}`
        : platformPicked.length === 1
          ? platformName(platformPicked[0])
          : `${platformPicked.length} plataformas`
      : "",
    hasCategory ? (picked.length === 0 ? `Todos de ${open}` : picked.length === 1 ? picked[0] : `${picked.length} subcategorias`) : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Screen>
      <TopBar />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={goBack} style={styles.backRow} hitSlop={8}>
          <Ionicons name="arrow-back" size={16} color={colors.textSecondary} />
          {/* TEXTO EDITÁVEL */}
          <Text style={{ fontSize: 12, color: colors.textSecondary, marginLeft: 4 }}>Voltar</Text>
        </TouchableOpacity>

        {/* PLATAFORMAS — PC, Console e Celular abrem o painel com as plataformas. TEXTOS EDITÁVEIS */}
        <Text style={[styles.title, { color: colors.textPrimary }]}>Plataformas</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Toque numa plataforma para escolher a loja ou o console.
        </Text>
        <View style={styles.row}>
          {PLATFORM_GROUPS.map((group) => {
            const active = platformOpen === group.code;
            return (
              <TouchableOpacity
                key={group.code}
                onPress={() => togglePlatformGroup(group.code)}
                accessibilityRole="button"
                accessibilityState={{ expanded: active }}
                style={[
                  styles.category,
                  styles.platformGroup,
                  {
                    backgroundColor: active ? colors.inputBackground : colors.card,
                    borderColor: active ? colors.accent : colors.cardBorder,
                  },
                ]}
              >
                <Ionicons name={group.icon} size={20} color={active ? colors.accent : colors.textSecondary} />
                <Text maxFontSizeMultiplier={1.3} style={[styles.categoryName, { color: colors.textPrimary }]}>
                  {group.name}
                </Text>
                <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 11, color: colors.textSecondary }}>
                  {plural(platformCounts.byGroup.get(group.code) ?? 0)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {platformOpen && (
          <View style={[styles.panel, { backgroundColor: colors.inputBackground, borderColor: colors.accent }]}>
            {/* TEXTO EDITÁVEL */}
            <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 8 }}>
              Escolha o que ver em {platformGroupName}
            </Text>
            <TouchableOpacity
              onPress={pickAllPlatforms}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: platformPicked !== null && platformPicked.length === 0 }}
              style={[
                styles.all,
                platformPicked !== null && platformPicked.length === 0
                  ? { backgroundColor: colors.accent, borderColor: colors.accent }
                  : { backgroundColor: colors.card, borderColor: colors.accent },
              ]}
            >
              {platformPicked !== null && platformPicked.length === 0 && (
                <Ionicons name="checkmark" size={14} color={colors.onAccent} />
              )}
              <Text
                maxFontSizeMultiplier={1.3}
                style={[
                  styles.allText,
                  { color: platformPicked !== null && platformPicked.length === 0 ? colors.onAccent : colors.accent },
                ]}
              >
                {/* TEXTO EDITÁVEL */}
                Todos de {platformGroupName}
              </Text>
              <Text
                maxFontSizeMultiplier={1.3}
                style={{
                  fontSize: 12,
                  color: platformPicked !== null && platformPicked.length === 0 ? colors.onAccent : colors.accent,
                }}
              >
                {platformCounts.byGroup.get(platformOpen) ?? 0}
              </Text>
            </TouchableOpacity>

            <View style={styles.subs}>
              {(PLATFORM_GROUPS.find((g) => g.code === platformOpen)?.platforms ?? []).map((platform) => {
                const on = !!platformPicked?.includes(platform.code);
                return (
                  <TouchableOpacity
                    key={platform.code}
                    onPress={() => togglePlatform(platform.code)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    style={[
                      styles.sub,
                      on
                        ? { backgroundColor: colors.pillActive, borderColor: colors.pillActive }
                        : { backgroundColor: colors.card, borderColor: colors.cardBorder },
                    ]}
                  >
                    {on && <Ionicons name="checkmark" size={12} color={colors.pillTextActive} />}
                    <Text maxFontSizeMultiplier={1.3} style={[styles.subText, { color: on ? colors.pillTextActive : colors.textPrimary }]}>
                      {platform.name}
                    </Text>
                    <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 11, color: on ? colors.pillTextActive : colors.textSecondary }}>
                      {platformCounts.byPlatform.get(platform.code) ?? 0}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* TEXTOS EDITÁVEIS */}
        <Text style={[styles.title, styles.sectionGap, { color: colors.textPrimary }]}>Categorias</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Toque numa categoria para ver as subcategorias.
        </Text>

        {rows.map((row) => (
          <View key={row.join()}>
            <View style={styles.row}>
              {row.map((name) => {
                const active = open === name;
                return (
                  <TouchableOpacity
                    key={name}
                    onPress={() => toggleCategory(name)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: active }}
                    style={[
                      styles.category,
                      {
                        backgroundColor: active ? colors.inputBackground : colors.card,
                        borderColor: active ? colors.accent : colors.cardBorder,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text maxFontSizeMultiplier={1.3} style={[styles.categoryName, { color: colors.textPrimary }]}>
                        {name}
                      </Text>
                      <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                        {plural(counts.byCategory.get(name) ?? 0)}
                      </Text>
                    </View>
                    <Ionicons
                      name={active ? "chevron-down" : "chevron-forward"}
                      size={16}
                      color={active ? colors.accent : colors.textSecondary}
                    />
                  </TouchableOpacity>
                );
              })}
              {row.length < COLUMNS && <View style={{ flex: 1 }} />}
            </View>

            {/* PAINEL — abre logo abaixo da fileira da categoria tocada */}
            {open && row.includes(open) && (
              <View style={[styles.panel, { backgroundColor: colors.inputBackground, borderColor: colors.accent }]}>
                {/* TEXTO EDITÁVEL */}
                <Text style={{ fontSize: 11, color: colors.textSecondary, marginBottom: 8 }}>
                  Escolha o que ver em {open}
                </Text>
                <TouchableOpacity
                  onPress={pickAll}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: picked !== null && picked.length === 0 }}
                  style={[
                    styles.all,
                    picked !== null && picked.length === 0
                      ? { backgroundColor: colors.accent, borderColor: colors.accent }
                      : { backgroundColor: colors.card, borderColor: colors.accent },
                  ]}
                >
                  {picked !== null && picked.length === 0 && <Ionicons name="checkmark" size={14} color={colors.onAccent} />}
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[styles.allText, { color: picked !== null && picked.length === 0 ? colors.onAccent : colors.accent }]}
                  >
                    {/* TEXTO EDITÁVEL */}
                    Todos os jogos de {open}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={{ fontSize: 12, color: picked !== null && picked.length === 0 ? colors.onAccent : colors.accent }}
                  >
                    {counts.byCategory.get(open) ?? 0}
                  </Text>
                </TouchableOpacity>

                <View style={styles.subs}>
                  {(CATEGORIES.find((c) => c.name === open)?.styles ?? []).map((style) => {
                    const on = !!picked?.includes(style);
                    return (
                      <TouchableOpacity
                        key={style}
                        onPress={() => toggleStyle(style)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        style={[
                          styles.sub,
                          on
                            ? { backgroundColor: colors.pillActive, borderColor: colors.pillActive }
                            : { backgroundColor: colors.card, borderColor: colors.cardBorder },
                        ]}
                      >
                        {on && <Ionicons name="checkmark" size={12} color={colors.pillTextActive} />}
                        <Text
                          maxFontSizeMultiplier={1.3}
                          style={[styles.subText, { color: on ? colors.pillTextActive : colors.textPrimary }]}
                        >
                          {style}
                        </Text>
                        <Text
                          maxFontSizeMultiplier={1.3}
                          style={{ fontSize: 11, color: on ? colors.pillTextActive : colors.textSecondary }}
                        >
                          {counts.byStyle.get(`${open}|${style}`) ?? 0}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        ))}
      </ScrollView>

      {/* BARRA BUSCAR / CANCELAR — sobe ao marcar algo; só o Buscar aplica o filtro */}
      {showBar && (
        <Animated.View
          style={[
            styles.bar,
            { backgroundColor: colors.headerBackground, borderColor: colors.cardBorder },
            {
              opacity: slide,
              transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [80, 0] }) }],
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={{ fontSize: 13, fontWeight: "600", color: colors.textPrimary }}>
              {summary}
            </Text>
            <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 11, color: colors.textSecondary }}>
              {plural(resultCount)}
            </Text>
          </View>
          {/* TEXTOS EDITÁVEIS */}
          <TouchableOpacity
            onPress={cancel}
            style={[styles.barButton, { borderColor: colors.cardBorder }]}
            accessibilityRole="button"
          >
            <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 13, color: colors.textSecondary, paddingVertical: 1 }}>
              Cancelar
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={search}
            style={[styles.barButton, { backgroundColor: colors.accent, borderColor: colors.accent }]}
            accessibilityRole="button"
          >
            <Ionicons name="search" size={14} color={colors.onAccent} />
            <Text maxFontSizeMultiplier={1.3} style={{ fontSize: 13, fontWeight: "700", color: colors.onAccent, paddingVertical: 1 }}>
              Buscar
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      <BottomTabs />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, paddingBottom: 24 },
  backRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  title: { fontSize: 20, fontWeight: "700" },
  subtitle: { fontSize: 12, marginTop: 2, marginBottom: 14 },
  row: { flexDirection: "row", gap: 8, marginBottom: 8 },
  category: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  // Botões de plataforma: três na fileira, ícone em cima e nome embaixo
  platformGroup: { flexDirection: "column", alignItems: "flex-start", gap: 4 },
  sectionGap: { marginTop: 12 },
  categoryName: { fontSize: 14, fontWeight: "700", paddingVertical: 1 },
  panel: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 8 },
  all: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  allText: { flex: 1, fontSize: 13, fontWeight: "700", paddingVertical: 1 },
  subs: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  sub: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  subText: { fontSize: 12, fontWeight: "600", paddingVertical: 1 },
  bar: {
    marginHorizontal: 8,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    elevation: 8,
    shadowColor: "#000000",
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  barButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
