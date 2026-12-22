import React, { useEffect, useMemo, useState } from "react";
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
import { ThemeOverride, useAppTheme } from "../../theme/ThemeContext";
import FeaturedGames from "../../components/FeaturedGames";
import { listBadge } from "../../data/profileLists";
import { useAuth } from "../../context/AuthContext";
import { useFollow } from "../../context/FollowContext";
import { useShareReview } from "../../context/ShareReviewContext";
import { ApiError, api, mediaUrl } from "../../services/api";
import { ApiPublicProfile, ApiReview, EXPERT_AREA_LABELS, LibraryStatus, Review, mapApiReview } from "../../types";
import { confirmAction } from "../../utils/confirm";

import { useLayout } from "../../utils/useLayout";
import { useGames } from "../../context/GamesContext";
import ProfileHero from "../../components/ProfileHero";
import ProfileHeroButton from "../../components/ProfileHeroButton";
import { MAX_FEATURED } from "../../components/FeaturedGames";
import { showcaseGames } from "../../utils/profileShowcase";
// PERFIL PÚBLICO — rota "/perfil-publico/{id}".
// Aberta ao tocar no nome de qualquer usuário (comentários, amigos, seguindo, moderação).
// Dados reais: GET /users/{id}/profile (sem e-mail), GET /reviews/user/{id}
// e GET /badges/users/{id} (badges equipadas, até 6).
// Perfil privado visto por quem não é amigo: a API manda content_hidden (sem bio) e
// recusa os comentários com 403; a tela mostra o aviso no lugar deles.
// Moderador/admin também vê o bloco de moderação e a lixeira em cada seção.
//
// A tela aparece com o TEMA DO DONO do perfil (o que ele equipou na loja).
// Ordem: capa → foto e nome → Em destaque → Ver lista de jogos → Análises.
export default function PerfilPublico() {
  const { theme } = useAppTheme();
  const [ownerTheme, setOwnerTheme] = useState<string | null | undefined>(undefined);
  // Enquanto o perfil carrega, fica o tema de quem está vendo
  return (
    <ThemeOverride themeId={ownerTheme === undefined ? theme.id : ownerTheme}>
      <PublicProfileView onOwnerTheme={setOwnerTheme} />
    </ThemeOverride>
  );
}

function PublicProfileView({ onOwnerTheme }: { onOwnerTheme: (themeId: string | null) => void }) {
  const { colors } = useAppTheme();
  const { shareReview } = useShareReview();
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
  // Listas da pessoa (null = escondidas por ela ou indisponíveis)
  const [library, setLibrary] = useState<Record<string, LibraryStatus> | null>(null);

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
        onOwnerTheme(p.theme_id ?? null);
        setContentHidden(!!p.content_hidden || r === null);
        setReviews(
          (r ?? []).map(mapApiReview).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date))
        );
        setError(null);
      })
      .catch((e) => setError(e.message ?? "Não foi possível carregar o perfil."))
      .finally(() => setLoading(false));
    // Listas: 403 quando a pessoa escondeu (perfil privado); o botão some
    setLibrary(null);
    api
      .get<{ game_id: string; status: LibraryStatus }[]>(`/api/v1/library/users/${id}`)
      .then((entries) => setLibrary(Object.fromEntries(entries.map((e) => [e.game_id, e.status]))))
      .catch(() => setLibrary(null));
    // As badges são um extra: se falharem, o perfil abre mesmo assim
    api
      .get<{ equipped: (string | null)[] }>(`/api/v1/badges/users/${id}`)
      .then((r) => setBadges(r.equipped.filter((badgeId): badgeId is string => !!badgeId && !!BADGE_IMAGES[badgeId])))
      .catch(() => setBadges([]));
  }, [id, onOwnerTheme]);

  // Selo dos destaques: a nota que o dono deu; sem nota, a lista em que o jogo está
  const ratings = useMemo(() => new Map(reviews.map((r) => [r.gameId, r.rating])), [reviews]);
  const badgeFor = (gameId: string) => {
    const rating = ratings.get(gameId);
    return rating ? `★ ${rating}` : listBadge(library?.[gameId]);
  };
  const libraryCount = library ? Object.keys(library).length : 0;
  // Site em tela larga: topo largo (ProfileHero) com até 9 capas em "Em destaque"
  const screenLayout = useLayout();
  const wide = screenLayout !== "phone";
  const { getGame } = useGames();
  const showcase = useMemo(
    // os favoritos da pessoa primeiro; sem favoritos, completa com notas e listas (até 6)
    () => showcaseGames(getGame, profile?.featured_game_ids ?? [], ratings, library, MAX_FEATURED),
    [getGame, profile?.featured_game_ids, ratings, library]
  );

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
    <Screen webFullWidth={wide}>
      {!wide && <BackBar title={name || "Perfil"} fallback={me?.accountType === "especialista" ? "/especialista" : "/"} />}
      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
      ) : !profile ? (
        <Text style={{ color: colors.danger, fontSize: 12, padding: 14 }}>{error ?? "Perfil não encontrado."}</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {wide && (
            <ProfileHero
              layout={screenLayout}
              bannerUri={mediaUrl(profile.banner_url)}
              bannerCrop={profile.banner_crop ?? null}
              avatarUrl={profile.avatar_url}
              avatarCrop={profile.avatar_crop ?? null}
              borderId={profile.border_id ?? null}
              name={name}
              nameStyleId={profile.name_style_id ?? null}
              subtitle={`@${profile.username}${isExpert && profile.company ? ` · ${profile.company}` : ""}`}
              tags={
                isExpert ? (
                  <View style={[styles.tag, { backgroundColor: colors.accent, alignSelf: "flex-start" }]}>
                    <Ionicons name="ribbon-outline" size={12} color={colors.onAccent} />
                    <Text style={[styles.tagText, { color: colors.onAccent }]}>
                      Especialista{profile.expertise_area ? ` · ${EXPERT_AREA_LABELS[profile.expertise_area]}` : ""}
                    </Text>
                  </View>
                ) : null
              }
              bio={profile.bio}
              badges={badges}
              stats={[
                ...(isExpert ? [{ value: profile.followers_count, label: "Seguidores" }] : []),
                { value: reviews.length, label: isExpert ? "Análises" : "Avaliações" },
                { value: avg === "–" ? "–" : `${avg} ★`, label: "Média" },
                ...(isExpert ? [] : [{ value: library ? libraryCount : "–", label: "Na lista" }]),
              ]}
              actions={
                <>
                  {!!library && !profile.library_hidden && (
                    <ProfileHeroButton
                      // TEXTO EDITÁVEL
                      label="Ver lista de jogos"
                      icon="albums-outline"
                      onPress={() =>
                        router.push({ pathname: "/listas/[id]", params: { id: profile.id, nome: name, tema: profile.theme_id ?? "" } })
                      }
                    />
                  )}
                  {!isMe && isExpert && (
                    <ProfileHeroButton
                      label={isFollowing(profile.id) ? "Seguindo" : "Seguir"}
                      icon={isFollowing(profile.id) ? "checkmark" : "add"}
                      filled={!isFollowing(profile.id)}
                      onPress={() => toggleFollow(profile.id).catch((e) => setError(e.message ?? "Não foi possível seguir."))}
                    />
                  )}
                  {!isMe && !isExpert && me?.accountType !== "especialista" && (
                    <View style={styles.wideFriend}>
                      <FriendButton userId={profile.id} username={profile.username} />
                    </View>
                  )}
                </>
              }
              featured={showcase}
              statuses={library ?? {}}
              ratingFor={(gameId) => ratings.get(gameId)}
              onOpenGame={(gameId) => router.push(`/jogo/${gameId}`)}
            />
          )}
          {/* CAPA — a mesma que a pessoa escolheu no próprio perfil (GIF continua animado) */}
          {!wide && (
          <View style={[styles.banner, { backgroundColor: colors.card }, !mediaUrl(profile.banner_url) && styles.noBanner]}>
            {!!mediaUrl(profile.banner_url) && (
              <CroppedImage uri={mediaUrl(profile.banner_url)!} crop={profile.banner_crop ?? null} />
            )}
          </View>
          )}

          <View style={[styles.body, wide && styles.wideBody]}>
            {!!error && <Text style={{ color: colors.danger, fontSize: 12 }}>{error}</Text>}

            {!wide && (
            <>
            {/* FOTO E NOME — foto centralizada sobre a capa, com a borda e o nome com estilo do dono */}
            <View style={styles.identity}>
              <AvatarWithBorder
                avatarUrl={profile.avatar_url}
                crop={profile.avatar_crop}
                name={name}
                size={92}
                borderId={profile.border_id}
                borderColor={colors.background}
              />
              <StyledName
                text={name}
                styleId={profile.name_style_id}
                scale={0.55}
                style={[styles.name, profile.border_id ? styles.nameBelowBorder : null]}
              />
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>@{profile.username}</Text>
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
              {!!profile.bio && <Text style={[styles.bio, { color: colors.textPrimary }]}>{profile.bio}</Text>}
            </View>

            {badges.length > 0 && (
              <View style={styles.badges} accessibilityLabel={`${badges.length} badges equipadas`}>
                {badges.map((badgeId) => (
                  <BadgeImage key={badgeId} id={badgeId} size={40} />
                ))}
              </View>
            )}

            {/* NÚMEROS — numa linha só */}
            <View style={styles.row}>
              {isExpert && <StatTile value={profile.followers_count} label="Seguidores" />}
              <StatTile value={reviews.length} label={isExpert ? "Análises" : "Avaliações"} />
              <StatTile value={avg === "–" ? "–" : `${avg} ★`} label="Média" />
              {!isExpert && <StatTile value={library ? libraryCount : "–"} label="Na lista" />}
            </View>

            {/* SEGUIR — não aparece na própria vitrine */}
            {!isMe && isExpert && (
              <TouchableOpacity
                onPress={() => toggleFollow(profile.id).catch((e) => setError(e.message ?? "Não foi possível seguir."))}
                style={[
                  styles.followButton,
                  { backgroundColor: isFollowing(profile.id) ? "transparent" : colors.accent, borderColor: colors.accent },
                ]}
              >
                <Text style={{ color: isFollowing(profile.id) ? colors.accent : colors.onAccent, fontSize: 13, fontWeight: "700" }}>
                  {isFollowing(profile.id) ? "Seguindo" : "Seguir"}
                </Text>
              </TouchableOpacity>
            )}

            {/* AMIZADE — entre contas normais; especialistas usam "Seguir" e não têm amigos */}
            {!isMe && !isExpert && me?.accountType !== "especialista" && (
              <FriendButton userId={profile.id} username={profile.username} />
            )}

            {/* EM DESTAQUE — até 3 jogos escolhidos pelo dono */}
            <FeaturedGames
              gameIds={profile.featured_game_ids ?? []}
              badgeFor={badgeFor}
              onOpenGame={(gameId) => router.push(`/jogo/${gameId}`)}
            />
            </>
            )}

            {/* VER LISTA DE JOGOS — some quando a pessoa escondeu as listas (perfil privado) */}
            {!wide && !!library && !profile.library_hidden && (
              <TouchableOpacity
                onPress={() => router.push({ pathname: "/listas/[id]", params: { id: profile.id, nome: name, tema: profile.theme_id ?? "" } })}
                style={[styles.listButton, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
              >
                <Ionicons name="albums-outline" size={18} color={colors.accent} />
                {/* TEXTO EDITÁVEL */}
                <Text style={{ flex: 1, color: colors.textPrimary, fontSize: 13, fontWeight: "700" }}>Ver lista de jogos</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  {libraryCount} {libraryCount === 1 ? "jogo" : "jogos"}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            )}

            <ModerationActions profile={profile} onChange={setProfile} />

            {/* ANÁLISES EM EVIDÊNCIA. TEXTO EDITÁVEL */}
            <Text style={[styles.section, { color: colors.textPrimary }]}>{isExpert ? "Análises" : "Avaliações"}</Text>
            {contentHidden ? (
              <View style={[styles.privateBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                <Ionicons name="lock-closed-outline" size={22} color={colors.textSecondary} />
                {/* TEXTO EDITÁVEL */}
                <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: "700" }}>Este perfil é privado</Text>
                {/* TEXTO EDITÁVEL */}
                <Text style={{ color: colors.textSecondary, fontSize: 12, textAlign: "center" }}>
                  Só amigos veem a bio e as avaliações de {name}.
                </Text>
              </View>
            ) : reviews.length === 0 ? (
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>Nenhuma avaliação publicada ainda.</Text>
            ) : (
              reviews.map((r) => (
                <ProfileGameSection
                  key={r.id}
                  review={r}
                  showExpertDetails={isExpert}
                  onOpenGame={() => router.push(`/jogo/${r.gameId}`)}
                  onDelete={canDeleteReviews && !isMe ? () => deleteReview(r) : undefined}
                  onShare={
                    isMe
                      ? () => shareReview({ gameTitle: r.gameTitle ?? "", cover: mediaUrl(r.gameCover), rating: r.rating, body: r.body })
                      : undefined
                  }
                />
              ))
            )}
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

const AVATAR = 92;

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  // BANNER_RATIO (3:2), a mesma proporção do fundo no próprio perfil e da tela "Ajustar fundo"
  banner: { width: "100%", aspectRatio: BANNER_RATIO, overflow: "hidden" },
  noBanner: { aspectRatio: undefined, height: 90 },
  body: { paddingHorizontal: 14, gap: 12 },
  identity: { alignItems: "center", gap: 4, marginTop: -AVATAR / 2 },
  name: { marginTop: 8, maxWidth: "90%" },
  nameBelowBorder: { marginTop: 30 },
  bio: { fontSize: 13, textAlign: "center", marginTop: 4, lineHeight: 18 },
  tag: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  tagText: { fontSize: 10, fontWeight: "700" },
  row: { flexDirection: "row", gap: 10 },
  // site em tela larga: o resto da página numa coluna centralizada, abaixo do topo largo
  wideBody: { width: "100%", maxWidth: 900, alignSelf: "center", paddingTop: 20 },
  wideFriend: { minWidth: 200 },
  followButton: { borderWidth: 1, borderRadius: 8, paddingVertical: 11, alignItems: "center" },
  listButton: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14 },
  section: { fontSize: 14, fontWeight: "700", marginTop: 4 },
  badges: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6 },
  privateBox: { borderWidth: 1, borderRadius: 10, padding: 16, alignItems: "center", gap: 6 },
});
