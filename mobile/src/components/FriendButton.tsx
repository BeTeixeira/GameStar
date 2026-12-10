import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { api } from "../services/api";
import { ApiFriend, ApiFriendRequest, ApiFriendRequestResult } from "../types";
import { confirmAction } from "../utils/confirm";

// Botão de amizade do perfil público. O estado vem das mesmas rotas da tela Amigos:
// - none:     "Adicionar amigo" → POST /friends/requests
// - outgoing: "Pedido enviado"  → tocar cancela (DELETE /friends/requests/{id})
// - incoming: "Aceitar pedido" (POST .../accept) ou "Recusar" (DELETE)
// - friends:  "Amigos" (desfazer a amizade continua na tela Amigos)
type State =
  | { kind: "loading" }
  | { kind: "none" }
  | { kind: "outgoing"; requestId: string }
  | { kind: "incoming"; requestId: string }
  | { kind: "friends" };

type Props = { userId: string; username: string };

export default function FriendButton({ userId, username }: Props) {
  const { colors } = useAppTheme();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [friends, requests] = await Promise.all([
        api.get<ApiFriend[]>("/api/v1/friends"),
        api.get<ApiFriendRequest[]>("/api/v1/friends/requests"),
      ]);
      if (friends.some((f) => f.user.id === userId)) return setState({ kind: "friends" });
      const request = requests.find((r) => r.user.id === userId);
      if (request) return setState({ kind: request.direction, requestId: request.id });
      setState({ kind: "none" });
    } catch {
      // sem o estado, oferece o pedido: a API responde se já houver amizade ou pedido
      setState({ kind: "none" });
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e: any) {
      setError(e.message ?? "Não foi possível concluir. Tente de novo.");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const send = () =>
    run(async () => {
      const result = await api.post<ApiFriendRequestResult>("/api/v1/friends/requests", { username });
      setState(result.status === "accepted" ? { kind: "friends" } : { kind: "outgoing", requestId: result.id });
    });

  const accept = (requestId: string) =>
    run(async () => {
      await api.post(`/api/v1/friends/requests/${requestId}/accept`, {});
      setState({ kind: "friends" });
    });

  const drop = (requestId: string) =>
    run(async () => {
      await api.delete(`/api/v1/friends/requests/${requestId}`);
      setState({ kind: "none" });
    });

  if (state.kind === "loading") return <ActivityIndicator color={colors.accent} style={{ marginVertical: 10 }} />;

  const filled = { backgroundColor: colors.accent, borderColor: colors.accent };
  const outline = { backgroundColor: "transparent", borderColor: colors.accent };

  return (
    <View style={{ gap: 6 }}>
      {/* TEXTOS EDITÁVEIS */}
      {state.kind === "none" && (
        <Button label="Adicionar amigo" icon="person-add-outline" style={filled} color={colors.onAccent} busy={busy} onPress={send} />
      )}
      {state.kind === "outgoing" && (
        <Button
          label="Pedido enviado · toque para cancelar"
          icon="time-outline"
          style={outline}
          color={colors.accent}
          busy={busy}
          onPress={() =>
            confirmAction(`Cancelar o pedido de amizade para @${username}?`, () => drop(state.requestId), "Cancelar pedido")
          }
        />
      )}
      {state.kind === "incoming" && (
        <View style={styles.pair}>
          <View style={{ flex: 1 }}>
            <Button label="Aceitar pedido" icon="checkmark" style={filled} color={colors.onAccent} busy={busy} onPress={() => accept(state.requestId)} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Recusar" icon="close" style={outline} color={colors.accent} busy={busy} onPress={() => drop(state.requestId)} />
          </View>
        </View>
      )}
      {state.kind === "friends" && (
        <Button label="Amigos" icon="people" style={outline} color={colors.accent} busy={false} disabled />
      )}
      {error && <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text>}
    </View>
  );
}

function Button({
  label,
  icon,
  style,
  color,
  busy,
  disabled,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  style: { backgroundColor: string; borderColor: string };
  color: string;
  busy: boolean;
  disabled?: boolean;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} disabled={busy || disabled} style={[styles.button, style]} activeOpacity={0.8}>
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          <Ionicons name={icon} size={15} color={color} />
          <Text style={{ color, fontSize: 13, fontWeight: "700" }}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  pair: { flexDirection: "row", gap: 8 },
});
