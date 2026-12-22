import React from "react";
import { KeyboardAvoidingView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "../theme/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useIsWide, WEB_CONTENT_MAX_WIDTH } from "../utils/useLayout";
import WebHeader from "./WebHeader";

type Props = {
  children: React.ReactNode;
  // Só no site em tela larga: true deixa o conteúdo ocupar a largura toda (telas com
  // arte larga, como Catálogo, jogo e perfil). Sem ele, o conteúdo fica centralizado.
  webFullWidth?: boolean;
  // Só no site em tela larga: fundo desenhado atrás da página inteira (ex.: <StarField />)
  webBackground?: React.ReactNode;
};

// ============================================================
// CONTAINER PADRÃO DE TODA TELA.
//
// No Android o app é desenhado de ponta a ponta (por trás da barra de
// status, da barra de navegação e do teclado). Este componente:
//   - afasta o conteúdo da barra de status (topo) e da barra de
//     navegação/gestos do celular (base);
//   - encolhe a tela quando o teclado abre, para os campos não ficarem
//     escondidos. "padding" funciona no iOS e no Android ponta a ponta.
//
// Toda tela nova deve usar <Screen> em volta do conteúdo.
//
// NO SITE EM TELA LARGA (useLayout: tablet/computador): mostra o cabeçalho do site
// (WebHeader) em cima, e a TopBar e as abas de baixo somem sozinhas. O conteúdo fica
// centralizado em até WEB_CONTENT_MAX_WIDTH px, a não ser que a tela peça webFullWidth.
// ============================================================
export default function Screen({ children, webFullWidth = false, webBackground }: Props) {
  const { colors } = useAppTheme();
  const { user } = useAuth();
  const wide = useIsWide();

  if (wide) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.background }]}>
        {webBackground}
        {user && <WebHeader />}
        <View style={[styles.fill, !webFullWidth && styles.centered]}>{children}</View>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centered: { width: "100%", maxWidth: WEB_CONTENT_MAX_WIDTH, alignSelf: "center" },
});
