import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { NavigationBar } from "expo-navigation-bar";
import { ThemeProvider, useAppTheme } from "../theme/ThemeContext";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { GamesProvider } from "../context/GamesContext";
import { LibraryProvider } from "../context/LibraryContext";
import { FollowProvider } from "../context/FollowContext";
import { NotificationsProvider } from "../context/NotificationsContext";
import { BadgesProvider } from "../context/BadgesContext";
import { CosmeticsProvider } from "../context/CosmeticsContext";
import { ShareReviewProvider } from "../context/ShareReviewContext";
import SessionScreen from "../components/SessionScreen";
import PageSkeleton from "../components/PageSkeleton";
import { useWebThemeVars } from "../utils/webTheme";
import { themeById, themeColors } from "../theme/themes";
import { identifyUser, initMonitoring, wrapRoot } from "../services/monitoring";
import { useEffect, useState } from "react";
import * as Font from "expo-font";
import { Ionicons } from "@expo/vector-icons";
import { Platform, StyleSheet, View } from "react-native";

initMonitoring();

// Layout raiz do app. Cada tela usa sua própria <TopBar />, então o
// cabeçalho padrão do Stack fica desligado (headerShown: false).
//
// PARA ADICIONAR UMA NOVA ROTA à navegação em pilha (stack), normalmente
// não é preciso mexer aqui — basta criar o arquivo em src/app. Só é preciso
// listar a tela abaixo se ela tiver regra de acesso: telas dentro do
// primeiro <Stack.Protected> só abrem com usuário logado; sem login o
// app mostra a tela "login". As telas de admin (src/app/admin/) só abrem
// para contas com role "admin"; as do especialista (src/app/especialista/) só para contas especialistas.
function RootStack() {
  const { colors, theme, setThemeId } = useAppTheme();
  const { user, session, isAdmin, isExpert, canModerate } = useAuth();

  useEffect(() => identifyUser(user?.id ?? null), [user?.id]);
  // Site: sem login (página inicial, entrar, criar conta) a barra de rolagem e o fundo
  // usam as cores padrão do app; com login, as do tema da pessoa
  useWebThemeVars(user ? colors : themeColors(themeById(null)));
  // Tema do app = o que a pessoa equipou na conta (sem login, fica o último usado no aparelho)
  const themeId = user?.themeId;
  useEffect(() => {
    if (user) setThemeId(themeId ?? null);
  }, [user, themeId, setThemeId]);

  // SITE (navegador): ao recarregar a página (F5), a conta ainda está voltando da API.
  // Se o Stack montasse agora, as telas protegidas achariam que não há login e o
  // endereço (ex.: /jogo/123) se perderia. Então o site espera a conta antes de montar
  // as telas. No app (Android) nada muda: o Stack monta por baixo da tela de abertura.
  // Enquanto isso o site mostra o esqueleto da página (no lugar de uma tela vazia).
  if (Platform.OS === "web" && session === "restoring" && !user) return <PageSkeleton withHeader />;

  return (
    <>
      {/* Barra de status: texto escuro nos temas claros (Claro, Sakura) */}
      <StatusBar style={theme.light ? "dark" : "light"} />
      {/* Esconde a barra de navegação do Android; ela volta ao deslizar de baixo para cima */}
      <NavigationBar hidden />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="index" />
          <Stack.Screen name="categorias" />
          <Stack.Screen name="feed" />
          <Stack.Screen name="biblioteca" />
          <Stack.Screen name="amigos" />
          <Stack.Screen name="perfil" />
          <Stack.Screen name="badges" />
          <Stack.Screen name="loja" />
          <Stack.Screen name="personalizar" />
          <Stack.Screen name="jogo/[id]" />
          <Stack.Screen name="perfil-publico/[id]" />
          <Stack.Screen name="listas/[id]" />
          <Stack.Screen name="pedir-especialista" />
          <Stack.Screen name="avisos" />
        </Stack.Protected>
        {/* Área do especialista (src/app/especialista/) — só contas especialistas */}
        <Stack.Protected guard={!!user && isExpert}>
          <Stack.Screen name="especialista/index" />
          <Stack.Screen name="especialista/catalogo" />
          <Stack.Screen name="especialista/analises" />
          <Stack.Screen name="especialista/nova-analise" />
          <Stack.Screen name="especialista/seguidores" />
        </Stack.Protected>
        {/* Moderação (src/app/moderacao.tsx) — moderador e admin */}
        <Stack.Protected guard={!!user && canModerate}>
          <Stack.Screen name="moderacao" />
        </Stack.Protected>
        <Stack.Protected guard={!!user && isAdmin}>
          <Stack.Screen name="admin/index" />
          <Stack.Screen name="admin/jogos" />
          <Stack.Screen name="admin/jogo" />
          <Stack.Screen name="admin/contas" />
          <Stack.Screen name="admin/conta/[id]" />
          <Stack.Screen name="admin/especialistas" />
          <Stack.Screen name="admin/moderacao" />
          <Stack.Screen name="admin/pedidos" />
          <Stack.Screen name="admin/pedido/[id]" />
        </Stack.Protected>
        {/* Sem login: no site abre primeiro a página inicial (apresentação do app); no app, o login */}
        <Stack.Protected guard={!user && Platform.OS === "web"}>
          <Stack.Screen name="inicio" />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
      {/* Abrindo o app: cobre a tela enquanto a sessão salva é conferida (o Stack fica montado por baixo) */}
      {session !== "ready" && (
        <View style={StyleSheet.absoluteFill}>
          <SessionScreen />
        </View>
      )}
    </>
  );
}

// Carrega a fonte dos ícones uma vez só, antes de montar as telas, tentando de novo se falhar.
// No Expo Go cada ícone tentava baixar a fonte ao mesmo tempo e, quando o download falhava,
// todos os ícones (estrelas inclusive) ficavam em branco. No APK a fonte já vem dentro do app.
function useIconFont() {
  const [ready, setReady] = useState(() => Font.isLoaded("ionicons"));
  useEffect(() => {
    if (ready) return;
    let cancelled = false;
    (async () => {
      for (let attempt = 0; attempt < 4 && !cancelled; attempt++) {
        try {
          await Font.loadAsync(Ionicons.font);
          break;
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
        }
      }
      if (!cancelled) setReady(true); // mesmo sem a fonte, abre o app em vez de travar
    })();
    return () => {
      cancelled = true;
    };
  }, [ready]);
  return ready;
}

function RootLayout() {
  const iconsReady = useIconFont();
  if (!iconsReady) return <View style={styles.gestureRoot} />;
  // GestureHandlerRootView: pinça e arrasto (ajuste da foto) precisam dele na raiz do app
  return (
    <GestureHandlerRootView style={styles.gestureRoot}>
      <ThemeProvider>
        <SafeAreaProvider>
          <AuthProvider>
            <NotificationsProvider>
              <GamesProvider>
                <LibraryProvider>
                  <FollowProvider>
                    <BadgesProvider>
                      <CosmeticsProvider>
                        <ShareReviewProvider>
                          <RootStack />
                        </ShareReviewProvider>
                      </CosmeticsProvider>
                    </BadgesProvider>
                  </FollowProvider>
                </LibraryProvider>
              </GamesProvider>
            </NotificationsProvider>
          </AuthProvider>
        </SafeAreaProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

export default wrapRoot(RootLayout);

const styles = StyleSheet.create({
  gestureRoot: { flex: 1 },
});
