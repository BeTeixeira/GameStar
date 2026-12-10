import React, { useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import ProfileField from "../ProfileField";
import { useAppTheme } from "../../theme/ThemeContext";
import { api } from "../../services/api";
import { ApiIgdbDraft, ApiIgdbSearchResult } from "../../types";

// Bloco "Importar do IGDB" do formulário de jogo novo (só admin).
// Busca: GET /api/v1/games/igdb-search?q=  → lista com capa, nome, ano e plataformas.
// Tocar num resultado: POST /api/v1/games/igdb-import → formulário preenchido (nada é salvo).
// Também aceita colar o link do IGDB (igdb.com/games/...) ou o número do jogo.

type Props = {
  onDraft: (draft: ApiIgdbDraft) => void;
};

const IGDB_LINK = /igdb\.com\/games\/|^\d+$/i;

// TEXTOS EDITÁVEIS — erros, pelo código de resposta da API
function igdbErrorMessage(e: any): string {
  const message = e?.message ?? "";
  if (e?.status === 409) return "Esse jogo já está no catálogo.";
  if (e?.status === 404) return "Jogo não encontrado no IGDB. Confira o link ou o número.";
  if (e?.status === 400 && /not configured/.test(message))
    return "A importação do IGDB ainda não foi configurada no servidor.";
  if (e?.status === 400 && /unavailable/.test(message))
    return "O IGDB não respondeu agora. Tente de novo em instantes.";
  if (e?.status === 400 && /not a full game/.test(message))
    return "Esse item é DLC, pacote ou mod. Escolha o jogo completo.";
  if (e?.status === 400 && /at least 2/.test(message)) return "Digite pelo menos 2 letras.";
  if (e?.status === 400 || e?.status === 422)
    return "Digite o nome do jogo, ou cole o link do IGDB (igdb.com/games/...).";
  return message || "Não foi possível falar com o IGDB.";
}

export default function IgdbImport({ onDraft }: Props) {
  const { colors } = useAppTheme();
  const [text, setText] = useState("");
  const [results, setResults] = useState<ApiIgdbSearchResult[] | null>(null);
  const [busy, setBusy] = useState<"search" | number | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const importDraft = async (reference: string, igdbId: number | "link") => {
    setBusy(igdbId === "link" ? "search" : igdbId);
    setMessage(null);
    try {
      const draft = await api.post<ApiIgdbDraft>("/api/v1/games/igdb-import", { url: reference });
      onDraft(draft);
      setResults(null);
      // TEXTO EDITÁVEL
      setMessage({ ok: true, text: `"${draft.title}" importado. Confira e toque em Cadastrar jogo.` });
    } catch (e: any) {
      setMessage({ ok: false, text: igdbErrorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const search = async () => {
    const query = text.trim();
    if (!query || busy !== null) return;
    // link ou número vai direto para a importação
    if (IGDB_LINK.test(query)) return importDraft(query, "link");
    setBusy("search");
    setMessage(null);
    try {
      const found = await api.get<ApiIgdbSearchResult[]>(
        `/api/v1/games/igdb-search?q=${encodeURIComponent(query)}`
      );
      setResults(found);
      // TEXTO EDITÁVEL
      if (found.length === 0) setMessage({ ok: false, text: "Nenhum jogo encontrado com esse nome." });
    } catch (e: any) {
      setResults(null);
      setMessage({ ok: false, text: igdbErrorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={[styles.box, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      {/* TEXTOS EDITÁVEIS */}
      <Text style={[styles.title, { color: colors.textPrimary }]}>Importar do IGDB</Text>
      <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 8 }}>
        Busque pelo nome (ou cole o link do IGDB) e toque no jogo para preencher o formulário.
      </Text>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <ProfileField
            label="Nome do jogo ou link do IGDB"
            value={text}
            onChangeText={setText}
            placeholder="ex: The Witcher 3"
            autoCorrect={false}
            maxLength={500}
            onSubmitEditing={search}
            returnKeyType="search"
          />
        </View>
        <TouchableOpacity
          onPress={search}
          disabled={busy !== null || !text.trim()}
          style={[styles.button, { backgroundColor: colors.accent, opacity: text.trim() ? 1 : 0.5 }]}
          accessibilityLabel="Buscar no IGDB"
        >
          {busy === "search" ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <Ionicons name="search" size={20} color={colors.onAccent} />
          )}
        </TouchableOpacity>
      </View>

      {results?.map((r) => (
        <TouchableOpacity
          key={r.igdb_id}
          onPress={() => importDraft(String(r.igdb_id), r.igdb_id)}
          disabled={busy !== null}
          style={[styles.result, { borderColor: colors.cardBorder }]}
          accessibilityLabel={`Importar ${r.title}`}
        >
          {r.cover_image_url ? (
            <Image source={{ uri: r.cover_image_url }} style={styles.cover} contentFit="cover" transition={150} />
          ) : (
            <View style={[styles.cover, { backgroundColor: colors.inputBackground }]} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: "600" }} numberOfLines={2}>
              {r.title}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 11 }} numberOfLines={1}>
              {[r.year, r.platforms.slice(0, 4).join(", ")].filter(Boolean).join(" · ")}
            </Text>
          </View>
          {busy === r.igdb_id ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Ionicons name="download-outline" size={18} color={colors.textSecondary} />
          )}
        </TouchableOpacity>
      ))}

      {message && (
        <Text style={{ color: message.ok ? colors.textSecondary : colors.danger, fontSize: 12 }}>
          {message.text}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 14 },
  title: { fontSize: 14, fontWeight: "700", marginBottom: 2 },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  button: { width: 46, height: 42, borderRadius: 8, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  result: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, paddingVertical: 8 },
  cover: { width: 40, height: 53, borderRadius: 4 },
});
