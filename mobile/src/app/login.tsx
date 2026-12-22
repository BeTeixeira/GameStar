import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  StyleSheet,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { useLocalSearchParams } from "expo-router";
import StarBackground, { useStarLayout } from "../components/StarBackground";
import { ThemeOverride, useAppTheme } from "../theme/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { registerConflictMessage, registerFormError } from "../utils/validation";

// Tela de login / cadastro. Usa POST /api/v1/auth/token e POST /api/v1/users.
// Depois do login o _layout.tsx troca automaticamente para o catálogo.
function LoginContent() {
  const { colors } = useAppTheme();
  const { login, register, sessionNotice } = useAuth();
  const insets = useSafeAreaInsets();
  const { formTop } = useStarLayout();
  // /login?modo=cadastro abre direto no cadastro (botão "Criar conta" da página inicial do site)
  const params = useLocalSearchParams<{ modo?: string }>();
  const [mode, setMode] = useState<"login" | "cadastro">(params.modo === "cadastro" ? "cadastro" : "login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCadastro = mode === "cadastro";

  const submit = async () => {
    if (!email.trim() || !password) {
      setError("Preencha email e senha.");
      return;
    }
    // cadastro: confere no app os mesmos limites da API (mensagens em português)
    const formError = isCadastro ? registerFormError(username, email, password) : null;
    if (formError) {
      setError(formError);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (isCadastro) await register(username, email, password);
      else await login(email, password);
    } catch (e: any) {
      const message: string = e?.message ?? "Não foi possível entrar.";
      setError(isCadastro ? registerConflictMessage(message) : message);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = [
    styles.input,
    // campos levemente translúcidos para o fundo de constelações aparecer por trás
    { backgroundColor: "rgba(22,14,46,0.78)", borderColor: colors.cardBorder, color: colors.textPrimary },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Fundo de estrelas em tela cheia */}
      <StarBackground />
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        {/* Rolável: com o teclado aberto em telas pequenas, campos e botão continuam alcançáveis */}
        <ScrollView
          contentContainerStyle={[
            styles.content,
            Platform.OS === "web" && styles.webContent,
            { paddingTop: formTop, paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
        <View style={styles.brand}>
          <Image source={require("../../assets/logo-gs.png")} style={styles.logo} contentFit="contain" priority="high" />
          <Text style={styles.brandName}>GameStar</Text>
        </View>
        {/* TEXTOS EDITÁVEIS */}
        <View style={styles.intro}>
          <Text style={[styles.introTitle, { color: colors.textPrimary }]}>
            {isCadastro ? "Crie sua conta" : "Entre na sua conta"}
          </Text>
          <Text style={[styles.introText, { color: colors.textSecondary }]}>
            {isCadastro
              ? "Avalie jogos, monte sua lista e veja o que seus amigos estão jogando."
              : "Que bom te ver de novo! Use seu email e senha."}
          </Text>
        </View>
        {isCadastro && (
          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="Nome de usuário"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
            style={inputStyle}
          />
        )}
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="none"
          keyboardType="email-address"
          style={inputStyle}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Senha"
          placeholderTextColor={colors.textSecondary}
          secureTextEntry
          style={inputStyle}
          onSubmitEditing={submit}
        />

        {!error && sessionNotice && <Text style={[styles.notice, { color: colors.star }]}>{sessionNotice}</Text>}
        {error && <Text style={styles.error}>{error}</Text>}

        <TouchableOpacity
          onPress={submit}
          disabled={loading}
          style={[styles.button, { backgroundColor: colors.accent, opacity: loading ? 0.7 : 1 }]}
        >
          {loading ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <Text style={[styles.buttonText, { color: colors.onAccent }]}>{isCadastro ? "Criar conta" : "Entrar"}</Text>
          )}
        </TouchableOpacity>

        {/* Troca entre entrar e criar conta: divisória "ou" e um botão de contorno bem visível */}
        <View style={styles.divider}>
          <View style={[styles.dividerLine, { backgroundColor: colors.cardBorder }]} />
          {/* TEXTO EDITÁVEL */}
          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{isCadastro ? "Já tem conta?" : "Ainda não tem conta?"}</Text>
          <View style={[styles.dividerLine, { backgroundColor: colors.cardBorder }]} />
        </View>
        <TouchableOpacity
          onPress={() => {
            setMode(isCadastro ? "login" : "cadastro");
            setError(null);
          }}
          style={[styles.secondaryButton, { borderColor: colors.accent }]}
          accessibilityRole="button"
        >
          {/* TEXTO EDITÁVEL */}
          <Text style={[styles.buttonText, { color: colors.accent }]}>{isCadastro ? "Entrar na minha conta" : "Criar uma conta"}</Text>
        </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 24, gap: 10 },
  // Só no site: o formulário não estica até as bordas numa tela larga
  webContent: { width: "100%", maxWidth: 440, alignSelf: "center" },
  brand: { alignItems: "center", marginBottom: 16 },
  intro: { alignItems: "center", gap: 4, marginBottom: 10 },
  introTitle: { fontSize: 18, fontWeight: "800" },
  introText: { fontSize: 13, textAlign: "center" },
  divider: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth },
  secondaryButton: { borderRadius: 8, borderWidth: 1, paddingVertical: 11, alignItems: "center", backgroundColor: "rgba(22,14,46,0.6)" },
  logo: { width: 112, height: 112 },
  brandName: { color: "#FFFFFF", fontSize: 28, fontWeight: "800", fontStyle: "italic", letterSpacing: 0.5, marginTop: 12 },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  error: { color: "#FF6B7A", fontSize: 12 },
  notice: { fontSize: 12 },
  button: { borderRadius: 8, paddingVertical: 12, alignItems: "center", marginTop: 4 },
  buttonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
});

// Tela de entrada com as cores fixas do GameStar: o tema escolhido na loja não vale aqui
// (quem saiu da conta ou ainda não entrou vê sempre o visual padrão do app)
export default function Login() {
  return (
    <ThemeOverride themeId={null}>
      <LoginContent />
    </ThemeOverride>
  );
}
