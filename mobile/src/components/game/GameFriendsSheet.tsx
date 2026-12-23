import React, { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../theme/ThemeContext";
import { api } from "../../services/api";
import { ApiGameFriendsSummary, LibraryStatus } from "../../types";
import FriendCard from "../FriendCard";
import StarRating from "../StarRating";

// Lista completa de "amigos jogaram" da página do jogo: quem são, o status na lista e a nota.
type Props = {
  visible: boolean;
  gameId: string;
  onClose: () => void;
  onOpenProfile: (userId: string) => void;
};

// TEXTOS EDITÁVEIS — o que aparece embaixo do nome
const STATUS_TEXT: Record<LibraryStatus, string> = {
  completed: "Zerou",
  playing: "Jogando agora",
  plan_to_play: "Quer jogar depois",
  disliked: "Não gostou",
};

export default function GameFriendsSheet({ visible, gameId, onClose, onOpenProfile }: Props) {
  const { colors } = useAppTheme();
  const [friends, setFriends] = useState<ApiGameFriendsSummary["friends"] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let alive = true;
    setFriends(null);
    setError(false);
    api
      .get<ApiGameFriendsSummary>(`/api/v1/games/${gameId}/friends?limit=100`)
      .then((r) => alive && setFriends(r.friends))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [visible, gameId]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        <View style={[styles.sheet, { backgroundColor: colors.background, borderColor: colors.cardBorder }]}>
          <View style={styles.header}>
            {/* TEXTOS EDITÁVEIS */}
            <Text style={[styles.title, { color: colors.textPrimary }]}>Amigos neste jogo</Text>
            <TouchableOpacity onPress={onClose} hitSlop={12} accessibilityLabel="Fechar">
              <Ionicons name="close" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          {error ? (
            <Text style={[styles.message, { color: colors.danger }]}>Não foi possível carregar a lista. Tente de novo.</Text>
          ) : friends === null ? (
            <ActivityIndicator color={colors.accent} style={styles.message} />
          ) : (
            <ScrollView>
              {friends.map((f) => (
                <FriendCard
                  key={f.id}
                  username={f.display_name || f.username}
                  avatarUrl={f.avatar_url}
                  avatarCrop={f.avatar_crop}
                  info={f.status ? STATUS_TEXT[f.status] : "Comentou este jogo"}
                  onPressName={() => onOpenProfile(f.id)}
                  actions={f.rating ? <StarRating rating={f.rating / 2} size={13} /> : undefined}
                />
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: 1, padding: 16, paddingBottom: 28, maxHeight: "75%" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  title: { fontSize: 16, fontWeight: "700" },
  message: { marginVertical: 24, textAlign: "center", fontSize: 13 },
});
