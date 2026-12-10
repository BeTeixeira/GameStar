import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import Screen from "../../components/Screen";
import BackBar from "../../components/BackBar";
import CroppedImage from "../../components/CroppedImage";
import AvatarWithBorder from "../../components/AvatarWithBorder";
import StyledName from "../../components/StyledName";
import { BANNER_RATIO } from "../../utils/crop";
import StatTile from "../../components/StatTile";
import ProfileGameSection from "../../components/ProfileGameSection";
import ModerationActions from "../../components/moderation/ModerationActions";
import BadgeImage from "../../components/BadgeImage";
import FriendButton from "../../components/FriendButton";
import { BADGE_IMAGES } from "../../data/badgeImages";
import { useAppTheme } from "../../theme/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { useFollow } from "../../context/FollowContext";
import { ApiError, api, mediaUrl } from "../../services/api";
import { ApiPublicProfile, ApiReview, EXPERT_AREA_LABELS, Review, mapApiReview } from "../../types";
import { confirmAction } from "../../utils/confirm";

// PERFIL PÚBLICO — rota "/perfil-publico/{id}".
// Aberta ao tocar no nome de qualquer usuário (comentários, amigos, seguindo, moderação).
// Dados reais: GET /users/{id}/profile (sem e-mail), GET /reviews/user/{id}
// e GET /badges/users/{id} (badges equipadas, até 6).
// Perfil privado visto por quem não é amigo: a API manda content_hidden (sem bio) e
// recusa os comentários com 403; a tela mostra o aviso no lugar deles.
// Moderador/admin também vê o bloco de moderação e a lixeira em cada seção.
export default function PerfilPublico() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user: me, isModerator, canModerate } = useAuth();
  const { isFollowing, toggleFollow } = useFollow();

  const [profile, setProfile] = useState<ApiPublicProfile | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [badges, setBadges] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [contentHidden, setContentHidden] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    const loadReviews = async (): Promise<ApiReview[] | null> => {
      try {
        return await api.get<ApiReview[]>(`/api/v1/reviews/user/${id}?limit=100`);
      } catch (e) {
        // 403 = perfil privado e você não é amigo: não é erro, a tela mostra o aviso
        if (e instanceof ApiError && e.status === 403) return null;
        throw e;
      }
    };
    Promise.all([api.get<ApiPublicProfile>(`/api/v1/users/${id}/profile`), loadReviews()])
      .then(([p, r]) => {
        setProfile(p);
        setContentHidden(!!p.content_hidden || r === null);
        setReviews(
          (r ?? []).map(mapApiReview).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date))
        );
        setError(null);
      })
      .catch((e) => setError(e.message ?? "Não foi possível carregar o perfil."))
      .finally(() => setLoading(false));
    // As badges são um extra: se falharem, o perfil abre mesmo assim
    api
      .get<{ equipped: (string | null)[] }>(`/api/v1/badges/users/${id}`)
      .then((r) => setBadges(r.equipped.filter((badgeId): badgeId is string => !!badgeId && !!BADGE_IMAGES[badgeId])))
      .catch(() => setBadges([]));
  }, [id]);

  const deleteReview = (review: Review) =>
    confirmAction(`Excluir o comentário sobre ${review.gameTitle ?? "este jogo"}?`, async () => {
      try {
        await api.delete(`/api/v1/moderation/reviews/${review.id}`);
        setReviews((list) => list.filter((r) => r.id !== review.id));
      } catch (e: any) {
        setError(e.message ?? "Não foi possível excluir.");
      }
    });

  const isMe = me?.id === id;
  const isExpert = profile?.account_type === "especialista";
  const name = profile ? profile.display_name || profile.username : "";
  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1).replace(".", ",") : "–";
  const protectedTarget = profile?.role === "admin" || profile?.role === "moderator";
  const canDeleteReviews = canModerate && !(isModerator && protectedTarget);

  return (
    <Screen>
      <BackBar title={name || "Perfil"} fallback={me?.accountType === "especialista" ? "/especialista" : "/"} />
      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
      ) : !profile ? (
        <Text style={{ color: colors.danger, fontSize: 12, padding: 14 }}>{error ?? "Perfil não encontrado."}</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {!!error && <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text>}
          {/* FUNDO DO PERFIL — o mesmo que a pessoa escolheu no próprio perfil (GIF continua animado) */}
          {!!mediaUrl(profile.banner_url) && (
            <View style={[styles.banner, { backgroundColor: colors.card }]}>
              <CroppedImage uri={mediaUrl(profile.banner_url)!} crop={profile.banner_crop ?? null} />
            </View>
          )}
          <View style={styles.identity}>
            {/* Foto com a borda do dono (a borda passa por fora: margem para não cobrir o nome) */}
            <AvatarWithBorder
              avatarUrl={profile.avatar_url}
              crop={profile.avatar_crop}
              name={name}
              size={64}
              borderId={profile.border_id}
              style={profile.border_id ? styles.borderedAvatar : undefined}
            />
            <View style={{ flex: 1, gap: 4 }}>
              <StyledName text={name} styleId={profile.name_style_id} scale={0.45} />
              {isExpert && (
                <View style={[styles.tag, { backgroundColor: colors.accent }]}>
                  <Ionicons name="ribbon-outline" size={12} color={colors.onAccent} />
                  <Text style={[styles.tagText, { color: colors.onAccent }]}>
                    Especialista{profile.expertise_area ? ` · ${EXPERT_AREA_LABELS[profile.expertise_area]}` : ""}
                  </Text>
                </View>
              )}
              {isExpert && !!profile.company && (
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{profile.company}</Text>
              )}
              <Text style={{ color: colors.textSecondary, fontSize: 11 }}>@{profile.username}</Text>
            </View>
          </View>

          {!!profile.bio && <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{profile.bio}</Text>}

          {badges.length > 0 && (
            <View style={styles.badges} accessibilityLabel={`${badges.length} badges equipadas`}>
              {badges.map((badgeId) => (
                <BadgeImage key={badgeId} id={badgeId} size={40} />
              ))}
            </View>
          )}

          {isExpert && (
            <View style={styles.row}>
              <StatTile value={profile.followers_count} label="Seguidores" />
              <StatTile value={reviews.length} label="Análises" />
              <StatTile value={avg === "–" ? "–" : `${avg} ★`} label="Média" />
            </View>
          )}

          {/* SEGUIR — não aparece na própria vitrine */}
          {!isMe && isExpert && (
            <TouchableOpacity
              onPress={() => toggleFollow(profile.id).catch((e) => setError(e.message ?? "Não foi possível seguir."))}
              style={[
                styles.followButton,
                { backgroundColor: isFollowing(profile.id) ? "transparent" : colors.accent, borderColor: colors.accent },
              ]}
            >
              <Text style={{ color: colors.onAccent, fontSize: 13, fontWeight: "700" }}>
                {isFollowing(profile.id) ? "Seguindo" : "Seguir"}
              </Text>
            </TouchableOpacity>
          )}

          {/* AMIZADE — entre contas normais; especialistas usam "Seguir" e não têm amigos */}
          {!isMe && !isExpert && me?.accountType !== "especialista" && (
            <FriendButton userId={profile.id} username={profile.username} />
          )}

          <ModerationActions profile={profile} onChange={setProfile} />

          <Text style={[styles.section, { color: colors.textPrimary }]}>{isExpert ? "Análises" : "Comentários"}</Text>
          {contentHidden ? (
            <View style={[styles.privateBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <Ionicons name="lock-closed-outline" size={22} color={colors.textSecondary} />
              {/* TEXTO EDITÁVEL */}
              <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: "700" }}>Este perfil é privado</Text>
              {/* TEXTO EDITÁVEL */}
              <Text style={{ color: colors.textSecondary, fontSize: 12, textAlign: "center" }}>
                Só amigos veem a bio e os comentários de {name}.
              </Text>
            </View>
          ) : reviews.length === 0 ? (
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Nenhum comentário publicado ainda.</Text>
          ) : (
            reviews.map((r) => (
              <ProfileGameSection
                key={r.id}
                review={r}
                showExpertDetails={isExpert}
                onOpenGame={() => router.push(`/jogo/${r.gameId}`)}
                onDelete={canDeleteReviews && !isMe ? () => deleteReview(r) : undefined}
              />
            ))
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 14, gap: 12 },
  identity: { flexDirection: "row", alignItems: "center", gap: 12 },
  // BANNER_RATIO (3:2), a mesma proporção do fundo no próprio perfil e da tela "Ajustar fundo"
  borderedAvatar: { marginHorizontal: 16, marginVertical: 18 },
  banner: { width: "100%", aspectRatio: BANNER_RATIO, borderRadius: 10, overflow: "hidden" },
  tag: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  tagText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  row: { flexDirection: "row", gap: 10 },
  followButton: { borderWidth: 1, borderRadius: 8, paddingVertical: 11, alignItems: "center" },
  section: { fontSize: 13, fontWeight: "700", marginTop: 4 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  privateBox: { borderWidth: 1, borderRadius: 10, padding: 16, alignItems: "center", gap: 6 },
});
