import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import StarField from "../components/StarField";
import { ThemeOverride, useAppTheme } from "../theme/ThemeContext";
import { useLayout, WebPressState } from "../utils/useLayout";

// ============================================================
// PÁGINA INICIAL DO SITE — rota "/inicio", só no navegador e só sem login
// (_layout.tsx manda quem não entrou para cá; no app Android abre direto o login).
// Mostra o que é o GameStar, um celular animado passando pelas telas do app,
// o botão do APK (ainda sem link) e os botões de criar conta e entrar.
// ============================================================

// Link do APK: quando existir, coloque aqui (ex.: a release no GitHub). Vazio = botão "em breve".
const APK_URL = "";

// Telas que o celular animado mostra, em sequência
const SLIDES = ["catalogo", "jogo", "feed"] as const;
type Slide = (typeof SLIDES)[number];
const SLIDE_MS = 3200;

// TEXTOS EDITÁVEIS (recursos mostrados embaixo)
const FEATURES: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[] = [
  { icon: "star-outline", title: "Avalie do seu jeito", text: "Dê de 1 a 5 estrelas e escreva o que achou de cada jogo." },
  { icon: "list-outline", title: "Sua lista de jogos", text: "Marque o que está jogando, o que zerou e o que quer jogar depois." },
  { icon: "people-outline", title: "Veja seus amigos", text: "Descubra o que seus amigos estão jogando e o que acharam." },
  { icon: "sparkles-outline", title: "Perfil com a sua cara", text: "Fundo, foto, badges e temas para deixar o perfil do seu jeito." },
];

function InicioContent() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const layout = useLayout();
  const phone = layout === "phone";
  const [apkNotice, setApkNotice] = useState(false);

  const openApk = () => {
    if (APK_URL && typeof window !== "undefined") window.open(APK_URL, "_blank");
    else setApkNotice(true);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StarField count={140} />
      <ScrollView contentContainerStyle={[styles.scroll, phone && { paddingHorizontal: 16 }]}>
        {/* Barra de cima */}
        <View style={[styles.nav, phone && styles.navPhone]}>
          <View style={styles.brand}>
            <Image source={require("../../assets/logo-gs.png")} style={styles.logo} contentFit="contain" priority="high" />
            <Text style={[styles.brandText, { color: colors.textPrimary }]}>
              Game<Text style={{ color: colors.accent }}>Star</Text>
            </Text>
          </View>
          <View style={styles.navActions}>
            <LinkButton label="Entrar" onPress={() => router.push("/login")} />
            {!phone && <MainButton label="Criar conta" small onPress={() => router.push("/login?modo=cadastro")} />}
          </View>
        </View>

        {/* Apresentação + celular animado */}
        <View style={[styles.hero, phone && styles.heroPhone]}>
          <View style={[styles.heroText, phone && { alignItems: "center" }]}>
            {/* TEXTOS EDITÁVEIS */}
            <Text style={[styles.kicker, { color: colors.accent }]}>CATÁLOGO E AVALIAÇÕES DE JOGOS</Text>
            <Text style={[styles.title, phone && styles.titlePhone, { color: colors.textPrimary }]}>
              Descubra, avalie e acompanhe seus jogos com os seus amigos.
            </Text>
            <Text style={[styles.lead, phone && { textAlign: "center" }, { color: colors.textSecondary }]}>
              No GameStar você monta sua lista, dá nota para o que jogou, lê a opinião de outros jogadores e vê o que a
              sua turma está jogando agora. Grátis, no celular e no computador.
            </Text>
            <View style={[styles.ctas, phone && { justifyContent: "center" }]}>
              <MainButton label="Criar conta grátis" icon="person-add-outline" onPress={() => router.push("/login?modo=cadastro")} />
              <OutlineButton label="Baixar o app (Android)" icon="logo-android" onPress={openApk} />
            </View>
            {apkNotice && (
              // TEXTO EDITÁVEL
              <Text style={[styles.notice, { color: colors.star }]}>O download do app chega em breve!</Text>
            )}
            <Pressable onPress={() => router.push("/login")} style={styles.loginLink}>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                Já tem conta? <Text style={{ color: colors.accent, fontWeight: "700" }}>Entrar</Text>
              </Text>
            </Pressable>
          </View>
          <PhoneDemo />
        </View>

        {/* Recursos */}
        <View style={[styles.features, phone && styles.featuresPhone]}>
          {FEATURES.map((f) => (
            <View key={f.title} style={[styles.feature, phone && styles.featurePhone, { backgroundColor: colors.card + "CC", borderColor: colors.cardBorder }]}>
              <View style={[styles.featureIcon, { backgroundColor: colors.accent + "26" }]}>
                <Ionicons name={f.icon} size={22} color={colors.accent} />
              </View>
              <Text style={[styles.featureTitle, { color: colors.textPrimary }]}>{f.title}</Text>
              <Text style={[styles.featureText, { color: colors.textSecondary }]}>{f.text}</Text>
            </View>
          ))}
        </View>

        {/* TEXTO EDITÁVEL */}
        <Text style={[styles.footer, { color: colors.textSecondary }]}>GameStar · versão beta</Text>
      </ScrollView>
    </View>
  );
}

// ------------------------------------------------------------
// Celular animado: passa pelas telas Catálogo → Jogo → Feed (desenhos simples, sem dados reais)
// ------------------------------------------------------------
function PhoneDemo() {
  const { colors } = useAppTheme();
  const [index, setIndex] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setInterval(() => {
      Animated.parallel([
        Animated.timing(fade, { toValue: 0, duration: 260, useNativeDriver: false }),
        Animated.timing(slide, { toValue: -24, duration: 260, useNativeDriver: false }),
      ]).start(() => {
        setIndex((i) => (i + 1) % SLIDES.length);
        slide.setValue(24);
        Animated.parallel([
          Animated.timing(fade, { toValue: 1, duration: 320, useNativeDriver: false }),
          Animated.timing(slide, { toValue: 0, duration: 320, useNativeDriver: false }),
        ]).start();
      });
    }, SLIDE_MS);
    return () => clearInterval(timer);
  }, [fade, slide]);

  const current: Slide = SLIDES[index];

  return (
    <View style={styles.phoneWrap}>
      <View style={[styles.phone, { backgroundColor: colors.background, borderColor: colors.cardBorder }]}>
        <View style={[styles.phoneNotch, { backgroundColor: colors.cardBorder }]} />
        <View style={styles.phoneTop}>
          <Text style={[styles.phoneBrand, { color: colors.textPrimary }]}>
            Game<Text style={{ color: colors.accent }}>Star</Text>
          </Text>
          <Ionicons name="notifications-outline" size={14} color={colors.textSecondary} />
        </View>
        <Animated.View style={[styles.phoneScreen, { opacity: fade, transform: [{ translateX: slide }] }]}>
          {current === "catalogo" && <DemoCatalog />}
          {current === "jogo" && <DemoGame />}
          {current === "feed" && <DemoFeed />}
        </Animated.View>
        <View style={[styles.phoneTabs, { borderColor: colors.cardBorder }]}>
          {(["game-controller", "albums", "star", "people", "person"] as const).map((icon, i) => (
            <Ionicons
              key={icon}
              name={icon}
              size={15}
              color={(current === "catalogo" && i === 0) || (current === "feed" && i === 1) ? colors.accent : colors.textSecondary}
            />
          ))}
        </View>
      </View>
      <View style={styles.dots}>
        {SLIDES.map((s, i) => (
          <View key={s} style={[styles.dot, { backgroundColor: i === index ? colors.accent : colors.cardBorder }]} />
        ))}
      </View>
    </View>
  );
}

// Capinha colorida (no lugar das capas reais dos jogos)
function DemoCover({ hue, height = 78 }: { hue: string; height?: number }) {
  return <View style={[styles.demoCover, { height, width: (height * 2) / 3, backgroundColor: hue }]} />;
}

const DEMO_HUES = ["#7C3AED", "#DB2777", "#0EA5E9", "#F59E0B", "#10B981", "#EF4444"];

function DemoCatalog() {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 10 }}>
      <View style={[styles.demoSearch, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Ionicons name="search" size={10} color={colors.textSecondary} />
        <Text style={[styles.demoTiny, { color: colors.textSecondary }]}>Buscar jogos...</Text>
      </View>
      <View style={[styles.demoHero, { backgroundColor: colors.accent + "55" }]}>
        <Text style={[styles.demoHeroTitle, { color: "#FFFFFF" }]}>Jogo em destaque</Text>
        <Text style={{ color: colors.star, fontSize: 9 }}>★★★★★</Text>
      </View>
      <Text style={[styles.demoLabel, { color: colors.textPrimary }]}>RPG</Text>
      <View style={styles.demoRow}>
        {DEMO_HUES.slice(0, 3).map((h) => (
          <DemoCover key={h} hue={h} />
        ))}
      </View>
      <Text style={[styles.demoLabel, { color: colors.textPrimary }]}>Ação</Text>
      <View style={styles.demoRow}>
        {DEMO_HUES.slice(3).map((h) => (
          <DemoCover key={h} hue={h} />
        ))}
      </View>
    </View>
  );
}

function DemoGame() {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 10, alignItems: "center" }}>
      <View style={[styles.demoArt, { backgroundColor: "#DB277755" }]} />
      <View style={{ marginTop: -54 }}>
        <DemoCover hue="#DB2777" height={96} />
      </View>
      <Text style={[styles.demoHeroTitle, { color: colors.textPrimary }]}>Aventura Estelar</Text>
      <Text style={{ color: colors.star, fontSize: 11 }}>★★★★☆ <Text style={{ color: colors.textSecondary }}>4,2</Text></Text>
      <View style={styles.demoRow}>
        {["Zerei", "Jogando", "Depois"].map((label, i) => (
          <View key={label} style={[styles.demoPill, { backgroundColor: i === 1 ? colors.accent : colors.card }]}>
            <Text style={[styles.demoTiny, { color: i === 1 ? colors.onAccent : colors.textSecondary }]}>{label}</Text>
          </View>
        ))}
      </View>
      <DemoComment name="rafa" text="Trilha sonora incrível!" />
    </View>
  );
}

function DemoFeed() {
  const { colors } = useAppTheme();
  return (
    <View style={{ gap: 10, alignItems: "center" }}>
      <DemoCover hue="#0EA5E9" height={130} />
      <Text style={[styles.demoHeroTitle, { color: colors.textPrimary }]}>Corrida Neon</Text>
      <Text style={{ color: colors.star, fontSize: 11 }}>★ 4,8 <Text style={{ color: colors.textSecondary }}>· 12 notas</Text></Text>
      <DemoComment name="julia" text="Joguei a noite toda, viciante demais." />
    </View>
  );
}

function DemoComment({ name, text }: { name: string; text: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.demoComment, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      <View style={styles.demoRow}>
        <View style={[styles.demoAvatar, { backgroundColor: colors.accent }]} />
        <Text style={[styles.demoTiny, { color: colors.textPrimary, fontWeight: "700" }]}>{name}</Text>
        <Text style={{ color: colors.star, fontSize: 9, marginLeft: "auto" }}>★★★★★</Text>
      </View>
      <Text style={[styles.demoTiny, { color: colors.textPrimary }]}>{text}</Text>
    </View>
  );
}

// ------------------------------------------------------------
// Botões da página
// ------------------------------------------------------------
type ButtonProps = { label: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap; small?: boolean };

function MainButton({ label, onPress, icon, small }: ButtonProps) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {({ hovered }: WebPressState) => (
        <View style={[styles.button, small && styles.buttonSmall, { backgroundColor: colors.accent, opacity: hovered ? 0.88 : 1 }]}>
          {icon && <Ionicons name={icon} size={17} color={colors.onAccent} />}
          <Text style={[styles.buttonText, { color: colors.onAccent }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

function OutlineButton({ label, onPress, icon }: ButtonProps) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {({ hovered }: WebPressState) => (
        <View
          style={[
            styles.button,
            { borderWidth: 1, borderColor: colors.accent, backgroundColor: hovered ? colors.accent + "22" : colors.card + "AA" },
          ]}
        >
          {icon && <Ionicons name={icon} size={17} color={colors.accent} />}
          <Text style={[styles.buttonText, { color: colors.accent }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

function LinkButton({ label, onPress }: ButtonProps) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {({ hovered }: WebPressState) => (
        <Text style={[styles.link, { color: hovered ? colors.textPrimary : colors.textSecondary }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { width: "100%", maxWidth: 1180, alignSelf: "center", paddingHorizontal: 32, paddingBottom: 40 },
  nav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 18 },
  navPhone: { paddingVertical: 12 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 36, height: 36 },
  brandText: { fontSize: 20, fontWeight: "800" },
  navActions: { flexDirection: "row", alignItems: "center", gap: 18 },
  link: { fontSize: 14, fontWeight: "700", paddingVertical: 6 },
  hero: { flexDirection: "row", alignItems: "center", gap: 48, paddingVertical: 40 },
  heroPhone: { flexDirection: "column", paddingVertical: 16, gap: 32 },
  heroText: { flex: 1, gap: 16 },
  kicker: { fontSize: 12, fontWeight: "800", letterSpacing: 1.5 },
  title: { fontSize: 44, lineHeight: 52, fontWeight: "800" },
  titlePhone: { fontSize: 28, lineHeight: 34, textAlign: "center" },
  lead: { fontSize: 16, lineHeight: 24, maxWidth: 560 },
  ctas: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 8 },
  notice: { fontSize: 13, fontWeight: "600" },
  loginLink: { paddingVertical: 4 },
  button: { flexDirection: "row", alignItems: "center", gap: 8, height: 48, paddingHorizontal: 22, borderRadius: 12 },
  buttonSmall: { height: 38, paddingHorizontal: 16, borderRadius: 10 },
  buttonText: { fontSize: 15, fontWeight: "700" },
  phoneWrap: { alignItems: "center", gap: 14 },
  phone: { width: 260, height: 520, borderRadius: 34, borderWidth: 6, overflow: "hidden", paddingHorizontal: 14 },
  phoneNotch: { width: 80, height: 16, borderRadius: 10, alignSelf: "center", marginTop: 8 },
  phoneTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10 },
  phoneBrand: { fontSize: 14, fontWeight: "800" },
  phoneScreen: { flex: 1 },
  phoneTabs: { flexDirection: "row", justifyContent: "space-around", paddingVertical: 12, borderTopWidth: 1 },
  dots: { flexDirection: "row", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  demoCover: { borderRadius: 6 },
  demoRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  demoSearch: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6 },
  demoTiny: { fontSize: 9 },
  demoHero: { height: 96, borderRadius: 10, justifyContent: "flex-end", padding: 10, gap: 2 },
  demoHeroTitle: { fontSize: 13, fontWeight: "800" },
  demoLabel: { fontSize: 11, fontWeight: "800" },
  demoArt: { height: 110, borderRadius: 10, alignSelf: "stretch" },
  demoPill: { borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 },
  demoComment: { alignSelf: "stretch", borderWidth: 1, borderRadius: 10, padding: 8, gap: 5 },
  demoAvatar: { width: 14, height: 14, borderRadius: 7 },
  features: { flexDirection: "row", gap: 16, marginTop: 24 },
  featuresPhone: { flexDirection: "column" },
  feature: { flex: 1, borderWidth: 1, borderRadius: 16, padding: 20, gap: 8 },
  featurePhone: { flex: 0 },
  featureIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  featureTitle: { fontSize: 15, fontWeight: "800" },
  featureText: { fontSize: 13, lineHeight: 19 },
  footer: { fontSize: 12, textAlign: "center", marginTop: 40 },
});

// Tela de entrada com as cores fixas do GameStar: o tema escolhido na loja não vale aqui
// (quem saiu da conta ou ainda não entrou vê sempre o visual padrão do app)
export default function Inicio() {
  return (
    <ThemeOverride themeId={null}>
      <InicioContent />
    </ThemeOverride>
  );
}
