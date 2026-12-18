import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import Screen from "../../components/Screen";
import TopBar from "../../components/TopBar";
import BottomTabs from "../../components/BottomTabs";
import ProfileField from "../../components/ProfileField";
import { useAppTheme } from "../../theme/ThemeContext";
import { useGames } from "../../context/GamesContext";
import { api } from "../../services/api";
import { ApiGame, ApiGameDraft, ApiIgdbDraft } from "../../types";
import CategoryPicker from "../../components/admin/CategoryPicker";
import PlatformPicker from "../../components/admin/PlatformPicker";
import IgdbImport from "../../components/admin/IgdbImport";

// Formulário de jogo do admin — rota "/admin/jogo" (novo) ou "/admin/jogo?id=<id>" (editar).
// API: POST /api/v1/games, PATCH /api/v1/games/{id}.
// "Importar da Steam" (só no novo): POST /api/v1/games/steam-import devolve o formulário
// preenchido a partir do link da loja. "Importar do IGDB" faz o mesmo pela busca no IGDB
// (components/admin/IgdbImport). Nada é salvo até tocar em "Cadastrar jogo".

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// TEXTOS EDITÁVEIS — erros da importação, pelo código de resposta da API
function importErrorMessage(e: any): string {
  if (e?.status === 409) return "Esse jogo já está no catálogo.";
  if (e?.status === 404) return "Jogo não encontrado na Steam. Confira o link.";
  if (e?.status === 400 && /Steam is unavailable/.test(e?.message ?? ""))
    return "A Steam não respondeu agora. Tente de novo em instantes.";
  if (e?.status === 400 || e?.status === 422)
    return "Cole o link da página do jogo na Steam (store.steampowered.com/app/...).";
  return e?.message ?? "Não foi possível importar da Steam.";
}

export default function AdminGameForm() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { refresh } = useGames();
  const isEdit = !!id;

  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");
  const [category, setCategory] = useState("");
  const [gameStyles, setGameStyles] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [developer, setDeveloper] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [description, setDescription] = useState("");
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [steamAppId, setSteamAppId] = useState<number | null>(null);
  const [igdbId, setIgdbId] = useState<number | null>(null);
  const [summaryInEnglish, setSummaryInEnglish] = useState(false);
  const [steamLink, setSteamLink] = useState("");
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editando: carrega os dados completos do jogo (inclui a data exata de lançamento)
  useEffect(() => {
    if (!id) return;
    api
      .get<ApiGame>(`/api/v1/games/${id}`)
      .then((g) => {
        setTitle(g.title);
        setGenre(g.genre ?? "");
        setCategory(g.category ?? "");
        setGameStyles(g.styles ?? []);
        setPlatforms(g.platforms ?? []);
        setDeveloper(g.developer ?? "");
        setReleaseDate(g.release_date ?? "");
        setCoverUrl(g.cover_image_url ?? "");
        setDescription(g.description ?? "");
        setScreenshots(g.screenshots ?? []);
        setSteamAppId(g.steam_app_id ?? null);
        setIgdbId(g.igdb_id ?? null);
      })
      .catch((e) => setError(e.message ?? "Não foi possível carregar o jogo."))
      .finally(() => setLoading(false));
  }, [id]);

  const importFromSteam = async () => {
    if (!steamLink.trim() || importing) return;
    setImporting(true);
    setImportMessage(null);
    setError(null);
    try {
      const draft = await api.post<ApiGameDraft>("/api/v1/games/steam-import", { url: steamLink.trim() });
      setTitle(draft.title);
      setGenre(draft.genre ?? "");
      setDeveloper(draft.developer ?? "");
      setReleaseDate(draft.release_date ?? "");
      setCoverUrl(draft.cover_image_url ?? "");
      setDescription(draft.description ?? "");
      setScreenshots(draft.screenshots);
      setSteamAppId(draft.steam_app_id);
      setIgdbId(null);
      setPlatforms(draft.platforms ?? ["steam"]);
      setSummaryInEnglish(false);
      // TEXTO EDITÁVEL
      setImportMessage({ ok: true, text: "Dados importados. Confira e toque em Cadastrar jogo." });
    } catch (e: any) {
      setImportMessage({ ok: false, text: importErrorMessage(e) });
    } finally {
      setImporting(false);
    }
  };

  // Rascunho do IGDB: preenche tudo, inclusive categoria e estilos
  const fillFromIgdb = (draft: ApiIgdbDraft) => {
    setTitle(draft.title);
    setGenre(draft.genre ?? "");
    setCategory(draft.category ?? "");
    setGameStyles(draft.styles ?? []);
    setPlatforms(draft.platforms ?? []);
    setDeveloper(draft.developer ?? "");
    setReleaseDate(draft.release_date ?? "");
    setCoverUrl(draft.cover_image_url ?? "");
    setDescription(draft.description ?? "");
    setScreenshots(draft.screenshots);
    setSteamAppId(draft.steam_app_id);
    setIgdbId(draft.igdb_id);
    setSummaryInEnglish(draft.description_in_english);
    setError(null);
  };

  const removeScreenshot = (uri: string) => setScreenshots((list) => list.filter((s) => s !== uri));

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/admin"));

  const save = async () => {
    if (!title.trim()) {
      setError("Informe o título.");
      return;
    }
    if (releaseDate.trim() && !DATE_REGEX.test(releaseDate.trim())) {
      setError("Data de lançamento no formato AAAA-MM-DD (ex: 2022-02-25).");
      return;
    }
    const orNull = (v: string) => v.trim() || null;
    const body = {
      title: title.trim(),
      genre: orNull(genre),
      category: category || null,
      styles: gameStyles,
      platforms,
      developer: orNull(developer),
      release_date: orNull(releaseDate),
      cover_image_url: orNull(coverUrl),
      description: orNull(description),
      screenshots,
      steam_app_id: steamAppId,
      igdb_id: igdbId,
    };
    setSaving(true);
    setError(null);
    try {
      if (isEdit) await api.patch(`/api/v1/games/${id}`, body);
      else await api.post("/api/v1/games", body);
      await refresh();
      goBack();
    } catch (e: any) {
      setError(e?.status === 409 ? "Esse jogo já está no catálogo." : e.message ?? "Não foi possível salvar o jogo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <TopBar />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={goBack} style={styles.backRow} hitSlop={8}>
          <Ionicons name="arrow-back" size={16} color={colors.textSecondary} />
          <Text style={{ fontSize: 12, color: colors.textSecondary, marginLeft: 4 }}>Voltar</Text>
        </TouchableOpacity>

        {/* TEXTO EDITÁVEL */}
        <Text style={[styles.title, { color: colors.textPrimary }]}>{isEdit ? "Editar jogo" : "Novo jogo"}</Text>

        {loading ? (
          <ActivityIndicator color={colors.accent} />
        ) : (
          <>
            {/* IMPORTAR DO IGDB — só ao cadastrar um jogo novo */}
            {!isEdit && <IgdbImport onDraft={fillFromIgdb} />}

            {/* IMPORTAR DA STEAM — só ao cadastrar um jogo novo */}
            {!isEdit && (
              <View style={[styles.importBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                {/* TEXTOS EDITÁVEIS */}
                <Text style={[styles.importTitle, { color: colors.textPrimary }]}>Importar da Steam</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 8 }}>
                  Cole o link da página do jogo na Steam para preencher tudo automaticamente.
                </Text>
                <View style={styles.importRow}>
                  <View style={{ flex: 1 }}>
                    <ProfileField
                      label="Link da Steam"
                      value={steamLink}
                      onChangeText={setSteamLink}
                      placeholder="store.steampowered.com/app/..."
                      keyboardType="url"
                      autoCapitalize="none"
                      autoCorrect={false}
                      maxLength={500}
                      onSubmitEditing={importFromSteam}
                      returnKeyType="search"
                    />
                  </View>
                  <TouchableOpacity
                    onPress={importFromSteam}
                    disabled={importing || !steamLink.trim()}
                    style={[styles.importButton, { backgroundColor: colors.accent, opacity: steamLink.trim() ? 1 : 0.5 }]}
                    accessibilityLabel="Importar da Steam"
                  >
                    {importing ? (
                      <ActivityIndicator color={colors.onAccent} />
                    ) : (
                      <Ionicons name="download-outline" size={20} color={colors.onAccent} />
                    )}
                  </TouchableOpacity>
                </View>
                {importMessage && (
                  <Text style={{ color: importMessage.ok ? colors.textSecondary : colors.danger, fontSize: 12 }}>
                    {importMessage.text}
                  </Text>
                )}
              </View>
            )}

            <ProfileField label="Título *" value={title} onChangeText={setTitle} maxLength={200} autoCapitalize="words" />
            <CategoryPicker
              category={category}
              styles={gameStyles}
              onChange={(c, st) => {
                setCategory(c);
                setGameStyles(st);
              }}
            />
            <PlatformPicker platforms={platforms} onChange={setPlatforms} />
            <ProfileField label="Gênero (texto livre, entra na busca)" value={genre} onChangeText={setGenre} maxLength={100} placeholder="ex: Ação, Indie" />
            <ProfileField label="Desenvolvedora" value={developer} onChangeText={setDeveloper} maxLength={200} />
            <ProfileField
              label="Data de lançamento"
              value={releaseDate}
              onChangeText={setReleaseDate}
              placeholder="AAAA-MM-DD"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
            <ProfileField
              label="URL da capa"
              value={coverUrl}
              onChangeText={setCoverUrl}
              placeholder="https://..."
              keyboardType="url"
              maxLength={500}
            />
            {coverUrl.trim().startsWith("http") && (
              <Image
                source={{ uri: coverUrl.trim() }}
                style={[styles.cover, { backgroundColor: colors.card }]}
                contentFit="contain"
                transition={150}
              />
            )}
            <ProfileField
              label="Sinopse"
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
              autoCapitalize="sentences"
              style={{ minHeight: 100 }}
            />
            {summaryInEnglish && (
              <View style={styles.warningRow}>
                <Ionicons name="language-outline" size={14} color={colors.danger} />
                {/* TEXTO EDITÁVEL */}
                <Text style={[styles.warningText, { color: colors.danger }]}>
                  Sinopse em inglês: traduza antes de salvar.
                </Text>
              </View>
            )}

            {/* FOTOS DA GALERIA — o X tira a foto do jogo ao salvar */}
            {/* TEXTOS EDITÁVEIS */}
            <Text style={[styles.label, { color: colors.textSecondary }]}>Fotos ({screenshots.length})</Text>
            {screenshots.length === 0 ? (
              <Text style={{ color: colors.textSecondary, fontSize: 11, marginBottom: 12 }}>
                Nenhuma foto. Importe da Steam para trazer as fotos do jogo.
              </Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shots}>
                {screenshots.map((uri) => (
                  <View key={uri}>
                    <Image
                      source={{ uri: uri.replace(/\.1920x1080\.jpg$/, ".600x338.jpg").replace("/t_1080p/", "/t_screenshot_med/") }}
                      style={[styles.shot, { backgroundColor: colors.card }]}
                      contentFit="cover"
                    />
                    <TouchableOpacity
                      onPress={() => removeScreenshot(uri)}
                      style={styles.shotRemove}
                      hitSlop={8}
                      accessibilityLabel="Remover foto"
                    >
                      <Ionicons name="close" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}

            {error && <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>}

            <TouchableOpacity
              onPress={save}
              disabled={saving}
              style={[styles.saveButton, { backgroundColor: colors.accent }]}
            >
              {saving ? (
                <ActivityIndicator color={colors.onAccent} />
              ) : (
                <Text style={[styles.saveText, { color: colors.onAccent }]}>{isEdit ? "Salvar alterações" : "Cadastrar jogo"}</Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
      <BottomTabs />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, paddingBottom: 40 },
  backRow: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  title: { fontSize: 17, fontWeight: "700", marginBottom: 12 },
  cover: { width: "100%", height: 220, borderRadius: 10, marginBottom: 12 },
  importBox: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 14 },
  importTitle: { fontSize: 14, fontWeight: "700", marginBottom: 2 },
  importRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  importButton: { width: 46, height: 42, borderRadius: 8, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  label: { fontSize: 12, marginBottom: 6 },
  shots: { gap: 8, paddingBottom: 12 },
  shot: { width: 160, height: 90, borderRadius: 8 },
  shotRemove: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  warningRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: -6, marginBottom: 12 },
  warningText: { fontSize: 12, flex: 1 },
  error: { fontSize: 12, marginBottom: 8 },
  saveButton: { borderRadius: 8, paddingVertical: 12, alignItems: "center", marginTop: 4 },
  saveText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
});
