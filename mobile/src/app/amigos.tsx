import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import Screen from "../components/Screen";
import { useAppTheme } from "../theme/ThemeContext";
import { ApiError, api } from "../services/api";
import {
  ApiFriend,
  ApiFriendPlaying,
  ApiFriendRequest,
  ApiFriendRequestResult,
  ApiFriendSuggestion,
  ApiTrendingGame,
  FriendPlaying,
  FriendSuggestion,
  mapApiFriendPlaying,
  mapApiFriendSuggestion,
  mapApiTrendingGame,
  TrendingGame,
} from "../types";
import { useFollow } from "../context/FollowContext";
import { useSocialList } from "../services/social";
import { mutualLabel, searchPeople, sinceLabel } from "../utils/social";
import { useIsWide } from "../utils/useLayout";
import { confirmAction, formatDate } from "../utils/confirm";
import TopBar from "../components/TopBar";
import BottomTabs from "../components/BottomTabs";
import FriendCard from "../components/FriendCard";
import FriendPlayingCard from "../components/FriendPlayingCard";
import FriendSuggestionCard from "../components/FriendSuggestionCard";
import SectionHeader from "../components/SectionHeader";
import TrendingList from "../components/TrendingList";

// Tela de Amigos — amizades aceitas e pedidos pendentes (/api/v1/friends).
// Para virar amigo, quem recebe o pedido precisa aceitar.
// NO CELULAR, tudo numa lista só: pedidos recebidos → jogando agora → mais comentados entre
// amigos → talvez você conheça → seus amigos → pedidos enviados. Digitar no campo procura
// entre os amigos; o botão ao lado envia um pedido para o nome digitado.
// NO SITE EM TELA LARGA continuam as abas Amigos | Solicitações pendentes.

// TEXTO EDITÁVEL — mensagens de erro da API (detail em inglês → português)
const ERROR_MESSAGES: Record<string, string> = {
  "You cannot add yourself as a friend.": "Você não pode adicionar a si mesmo.",
  "You are already friends.": "Vocês já são amigos.",
  "Friend request already sent.": "Você já enviou um pedido para essa pessoa.",
};

function friendlyError(e: any): string {
  if (e instanceof ApiError && e.status === 404) return "Usuário não encontrado.";
  return ERROR_MESSAGES[e?.message] ?? e?.message ?? "Algo deu errado.";
}

export default function Amigos() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const [tab, setTab] = useState<"amigos" | "pendentes">("amigos");
  const [friends, setFriends] = useState<ApiFriend[]>([]);
  const [requests, setRequests] = useState<ApiFriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [username, setUsername] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const wide = useIsWide();
  const { isFollowing, toggleFollow } = useFollow();
  const { items: playing, reload: reloadPlaying } = useSocialList<ApiFriendPlaying, FriendPlaying>(
    wide ? null : "/api/v1/friends/playing",
    mapApiFriendPlaying
  );
  const { items: trending, reload: reloadTrending } = useSocialList<ApiTrendingGame, TrendingGame>(
    wide ? null : "/api/v1/games/trending?scope=friends&limit=3",
    mapApiTrendingGame
  );
  const { items: suggestions, reload: reloadSuggestions } = useSocialList<ApiFriendSuggestion, FriendSuggestion>(
    wide ? null : "/api/v1/friends/suggestions",
    mapApiFriendSuggestion
  );
  const [requested, setRequested] = useState<string[]>([]); // sugestões que já receberam pedido
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [f, r] = await Promise.all([
        api.get<ApiFriend[]>("/api/v1/friends"),
        api.get<ApiFriendRequest[]>("/api/v1/friends/requests"),
      ]);
      setFriends(f);
      setRequests(r);
    } catch (e: any) {
      setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  // Recarrega sempre que a tela aparece (ex: voltando de outra aba)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // Executa uma ação da API e recarrega as listas
  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (e: any) {
      setError(friendlyError(e));
    }
    await load();
  };

  const reloadAll = () => Promise.all([load(), reloadPlaying(), reloadTrending(), reloadSuggestions()]);

  // Aceitar muda quem aparece nas outras seções
  const accept = async (id: string) => {
    await run(() => api.post(`/api/v1/friends/requests/${id}/accept`, {}));
    await Promise.all([reloadPlaying(), reloadTrending(), reloadSuggestions()]);
  };

  const actOnSuggestion = async (s: FriendSuggestion) => {
    setBusyId(s.id);
    setError(null);
    try {
      if (s.kind === "expert") await toggleFollow(s.id);
      else {
        await api.post<ApiFriendRequestResult>("/api/v1/friends/requests", { username: s.username });
        setRequested((ids) => [...ids, s.id]);
        await load();
      }
    } catch (e: any) {
      setError(friendlyError(e));
    } finally {
      setBusyId(null);
    }
  };

  const sendRequest = async () => {
    const name = username.trim();
    if (!name) return;
    setSending(true);
    setFeedback(null);
    try {
      const result = await api.post<ApiFriendRequestResult>("/api/v1/friends/requests", {
        username: name,
      });
      setUsername("");
      // TEXTO EDITÁVEL
      setFeedback({
        ok: true,
        text:
          result.status === "accepted"
            ? `Agora você e ${result.user.username} são amigos!`
            : `Pedido enviado para ${result.user.username}.`,
      });
      await load();
    } catch (e: any) {
      setFeedback({ ok: false, text: friendlyError(e) });
    } finally {
      setSending(false);
    }
  };

  const incomingCount = requests.filter((r) => r.direction === "incoming").length;

  const tabButton = (value: "amigos" | "pendentes", label: string) => (
    <TouchableOpacity
      onPress={() => setTab(value)}
      style={[
        styles.tab,
        {
          backgroundColor: tab === value ? colors.pillActive : colors.pillInactive,
          borderColor: colors.cardBorder,
        },
      ]}
    >
      <Text style={{ fontSize: 12, color: tab === value ? colors.pillTextActive : colors.pillTextInactive }}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const iconButton = (name: React.ComponentProps<typeof Ionicons>["name"], color: string, onPress: () => void) => (
    <TouchableOpacity onPress={onPress} hitSlop={8}>
      <Ionicons name={name} size={20} color={color} />
    </TouchableOpacity>
  );

  const renderFriend = ({ item }: { item: ApiFriend }) => (
    <FriendCard
      username={item.user.username}
      avatarUrl={item.user.avatar_url}
        avatarCrop={item.user.avatar_crop}
      onPressName={() => router.push(`/perfil-publico/${item.user.id}`)}
      // TEXTO EDITÁVEL
      info={`Amigos desde ${formatDate(item.since)}`}
      actions={iconButton("person-remove-outline", colors.textSecondary, () =>
        confirmAction(
          `Desfazer amizade com ${item.user.username}?`,
          () => run(() => api.delete(`/api/v1/friends/${item.user.id}`)),
          "Desfazer"
        )
      )}
    />
  );

  const renderRequest = ({ item }: { item: ApiFriendRequest }) =>
    item.direction === "incoming" ? (
      <FriendCard
        username={item.user.username}
        avatarUrl={item.user.avatar_url}
        avatarCrop={item.user.avatar_crop}
        onPressName={() => router.push(`/perfil-publico/${item.user.id}`)}
        // TEXTOS EDITÁVEIS
        info={(!wide && mutualLabel(item.mutual_count)) || "Quer ser seu amigo"}
        actions={
          <>
            {wide ? (
              iconButton("checkmark-circle", colors.accent, () => accept(item.id))
            ) : (
              <TouchableOpacity
                onPress={() => accept(item.id)}
                hitSlop={6}
                style={[styles.accept, { backgroundColor: colors.accent }]}
                accessibilityRole="button"
                accessibilityLabel={`Aceitar o pedido de ${item.user.username}`}
              >
                <Text style={[styles.acceptText, { color: colors.onAccent }]} maxFontSizeMultiplier={1.3}>
                  Aceitar
                </Text>
              </TouchableOpacity>
            )}
            {iconButton("close-circle-outline", colors.danger, () =>
              run(() => api.delete(`/api/v1/friends/requests/${item.id}`))
            )}
          </>
        }
      />
    ) : (
      <FriendCard
        username={item.user.username}
        avatarUrl={item.user.avatar_url}
        avatarCrop={item.user.avatar_crop}
        onPressName={() => router.push(`/perfil-publico/${item.user.id}`)}
        info="Pedido enviado — aguardando" // TEXTO EDITÁVEL
        actions={iconButton("close-circle-outline", colors.textSecondary, () =>
          confirmAction(
            `Cancelar o pedido para ${item.user.username}?`,
            () => run(() => api.delete(`/api/v1/friends/requests/${item.id}`)),
            "Cancelar pedido"
          )
        )}
      />
    );

  const searching = !wide && username.trim().length > 0;
  const shownFriends = searching ? searchPeople(friends, username, (f) => f.user.username) : friends;
  const incoming = requests.filter((r) => r.direction === "incoming");
  const outgoing = requests.filter((r) => r.direction === "outgoing");
  const openGame = (id: string) => router.push(`/jogo/${id}`);
  const openProfile = (id: string) => router.push(`/perfil-publico/${id}`);

  // CELULAR — seções acima da lista de amigos (somem durante a busca e quando não há o que mostrar)
  const sections = (
    <View>
      {!searching && (
        <>
          {/* TEXTOS EDITÁVEIS */}
          {incoming.length > 0 && (
            <View style={styles.section}>
              <SectionHeader title={incoming.length === 1 ? "Pedido de amizade" : `Pedidos de amizade (${incoming.length})`} />
              {incoming.map((item) => (
                <React.Fragment key={item.id}>{renderRequest({ item })}</React.Fragment>
              ))}
            </View>
          )}
          {!!playing?.length && (
            <View style={styles.section}>
              <SectionHeader title="Jogando agora" />
              {playing.map((p) => (
                <FriendPlayingCard
                  key={p.friend.id}
                  item={p}
                  since={sinceLabel(p.since)}
                  onOpenGame={() => openGame(p.game.id)}
                  onOpenProfile={() => openProfile(p.friend.id)}
                />
              ))}
            </View>
          )}
          {!!trending?.length && <TrendingList title="Mais comentados entre amigos" items={trending} onOpenGame={openGame} />}
          {!!suggestions?.length && (
            <View style={styles.section}>
              <SectionHeader title="Talvez você conheça" />
              {suggestions.map((s) => (
                <FriendSuggestionCard
                  key={s.id}
                  suggestion={s}
                  done={s.kind === "expert" ? isFollowing(s.id) : requested.includes(s.id)}
                  busy={busyId === s.id}
                  onAction={() => actOnSuggestion(s)}
                  onOpenProfile={() => openProfile(s.id)}
                />
              ))}
            </View>
          )}
        </>
      )}
      <SectionHeader title={searching ? "Amigos encontrados" : `Seus amigos (${friends.length})`} />
    </View>
  );

  const sentRequests = searching || outgoing.length === 0 ? null : (
    <View style={styles.sent}>
      {/* TEXTO EDITÁVEL */}
      <SectionHeader title={`Pedidos enviados (${outgoing.length})`} />
      {outgoing.map((item) => (
        <React.Fragment key={item.id}>{renderRequest({ item })}</React.Fragment>
      ))}
    </View>
  );

  const emptyText = searching
    ? `Nenhum amigo com esse nome. Toque no botão ao lado para enviar um pedido a "${username.trim()}".`
    : tab === "amigos"
    ? "Você ainda não tem amigos. Adicione alguém pelo nome de usuário acima."
    : "Nenhum pedido pendente.";

  return (
    <Screen>
      <TopBar />

      <View style={styles.content}>
        {/* Adicionar amigo pelo nome de usuário */}
        <View style={styles.addRow}>
          <TextInput
            value={username}
            onChangeText={(t) => {
              setUsername(t);
              setFeedback(null);
            }}
            placeholder={wide ? "Nome de usuário do amigo" : "Buscar ou adicionar pelo nome de usuário"} // TEXTO EDITÁVEL
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="send"
            onSubmitEditing={sendRequest}
            selectionColor={colors.accent}
            style={[
              styles.input,
              { backgroundColor: colors.card, borderColor: colors.cardBorder, color: colors.textPrimary },
            ]}
          />
          <TouchableOpacity
            onPress={sendRequest}
            disabled={sending || !username.trim()}
            accessibilityRole="button"
            accessibilityLabel="Enviar pedido de amizade" // TEXTO EDITÁVEL
            style={[styles.addButton, { backgroundColor: colors.accent, opacity: sending || !username.trim() ? 0.6 : 1 }]}
          >
            {sending ? (
              <ActivityIndicator color={colors.onAccent} size="small" />
            ) : (
              <Ionicons name="person-add" size={16} color={colors.onAccent} />
            )}
          </TouchableOpacity>
        </View>
        {feedback && (
          <Text style={[styles.feedback, { color: feedback.ok ? colors.accent : colors.danger }]}>{feedback.text}</Text>
        )}

        {wide && (
        <View style={styles.tabs}>
          {/* TEXTO EDITÁVEL */}
          {tabButton("amigos", `Amigos (${friends.length})`)}
          {tabButton("pendentes", incomingCount ? `Solicitações pendentes (${incomingCount})` : "Solicitações pendentes")}
        </View>
        )}

        {error && <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>}

        <FlatList<ApiFriend | ApiFriendRequest>
          data={tab === "amigos" ? shownFriends : requests}
          ListHeaderComponent={wide ? null : sections}
          ListFooterComponent={wide ? null : sentRequests}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={wide ? undefined : styles.list}
          keyExtractor={(item) => ("friendship_id" in item ? item.friendship_id : item.id)}
          renderItem={({ item }) =>
            "friendship_id" in item ? renderFriend({ item }) : renderRequest({ item })
          }
          refreshControl={<RefreshControl refreshing={false} onRefresh={reloadAll} tintColor={colors.accent} />}
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator color={colors.accent} style={{ marginTop: 16 }} />
            ) : (
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{emptyText}</Text>
            )
          }
        />
      </View>
      <BottomTabs />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, padding: 12 },
  addRow: { flexDirection: "row", gap: 8, marginBottom: 6 },
  input: { flex: 1, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13 },
  addButton: { width: 44, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  feedback: { fontSize: 12, marginBottom: 6 },
  tabs: { flexDirection: "row", gap: 8, marginTop: 6, marginBottom: 12 },
  tab: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  section: { marginBottom: 14 },
  sent: { marginTop: 14 },
  list: { paddingTop: 8, paddingBottom: 16 },
  accept: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 },
  acceptText: { fontSize: 12, fontWeight: "700", paddingVertical: 1 },
  error: { fontSize: 12, marginBottom: 8 },
});
