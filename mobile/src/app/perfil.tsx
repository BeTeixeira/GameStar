import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Switch,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import { useAppTheme } from "../theme/ThemeContext";
import { ProfileImage, useAuth } from "../context/AuthContext";
import { useLibrary } from "../context/LibraryContext";
import { ApiError, LocalFile, api, mediaUrl } from "../services/api";
import { ApiFriend, EXPERT_AREAS, EXPERT_AREA_LABELS, ExpertArea, Game, ImageCrop } from "../types";
import Screen from "../components/Screen";
import TopBar from "../components/TopBar";
import BottomTabs from "../components/BottomTabs";
import AvatarWithBorder from "../components/AvatarWithBorder";
import StyledName from "../components/StyledName";
import FeaturedGames, { MAX_FEATURED } from "../components/FeaturedGames";
import FeaturedPicker from "../components/FeaturedPicker";
import { listBadge } from "../data/profileLists";
import { THEMES } from "../data/temas";
import { BORDERS, NAME_STYLES } from "../data/personalizacao";
import CroppedImage from "../components/CroppedImage";
import ImageAdjustModal from "../components/ImageAdjustModal";
import { BANNER_RATIO } from "../utils/crop";
import SectionCard from "../components/SectionCard";
import ProfileField from "../components/ProfileField";
import SelectField from "../components/SelectField";
import ConfirmModal from "../components/ConfirmModal";
import BadgeSlots from "../components/BadgeSlots";
import { MAX_SLOTS, useBadges } from "../context/BadgesContext";
import { showNotice } from "../utils/confirm";
import { useLayout } from "../utils/useLayout";
import { useGames } from "../context/GamesContext";
import ProfileHero from "../components/ProfileHero";
import ProfileHeroButton from "../components/ProfileHeroButton";
import { memberSince } from "../utils/profileShowcase";

// Tela de perfil — rota "/perfil". Cabeçalho (fundo, foto, estatísticas) +
// edição da conta. Tudo é salvo na API em /api/v1/users/me.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DELETE_WORD = "EXCLUIR"; // palavra que o usuário digita para confirmar a exclusão

// Limites da API (backend/app/infrastructure/storage.py)
const MAX_MB: Record<ProfileImage, number> = { avatar: 5, banner: 10 };

// TEXTO EDITÁVEL — mensagens de erro da API (detail em inglês → português)
function friendlyError(e: any): string {
  const msg: string = e?.message ?? "";
  if (msg.startsWith("Email")) return "Esse e-mail já está em uso.";
  if (msg.startsWith("Username")) return "Esse nome de usuário já está em uso.";
  if (msg === "Current password is incorrect.") return "Senha atual incorreta.";
  if (msg === "Current password is required to change the email.")
    return "Informe sua senha atual para trocar o e-mail.";
  if (msg === "New password must be different from the current one.")
    return "A nova senha deve ser diferente da atual.";
  if (msg === "Password is incorrect.") return "Senha incorreta.";
  if (msg.startsWith("Image is too large")) return "Imagem muito grande.";
  if (msg.startsWith("Video is too large")) return "Vídeo muito grande (máx. 10 MB).";
  if (msg.startsWith("Could not read this video")) return "Não deu para ler esse vídeo. Tente outro arquivo.";
  if (msg.startsWith("Unsupported image format")) return "Formato não suportado. Use PNG, JPG, WebP ou GIF.";
  return msg || "Algo deu errado. Tente de novo.";
}

// Abre a galeria e devolve o arquivo escolhido. Sem o recorte do Android (allowsEditing),
// que transformaria o GIF em imagem parada: o ajuste é feito na tela "Ajustar foto".
// legacy: no Android abre o seletor de arquivos do sistema (Galeria, Arquivos, Downloads...)
// em vez do seletor de fotos novo, que mostra só o Google Fotos e esconde GIFs baixados.
// Vídeos entram porque o "GIF" do WhatsApp e do teclado é um MP4: o servidor converte os
// primeiros segundos em imagem animada (backend/app/infrastructure/video_convert.py).
async function pickImage(): Promise<ImagePicker.ImagePickerAsset | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images", "videos"],
    allowsEditing: false,
    quality: 1,
    legacy: true,
  });
  return result.canceled ? null : result.assets[0];
}

const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif", "mp4", "webm", "mov"];
const VIDEO_MAX_MB = 10;

const isVideo = (asset: ImagePicker.ImagePickerAsset) =>
  asset.type === "video" || !!asset.mimeType?.startsWith("video/");

// O seletor de arquivos devolve endereços "content://" sem extensão: o tipo vem do mimeType
function toLocalFile(asset: ImagePicker.ImagePickerAsset): LocalFile {
  const fromName = (asset.fileName ?? asset.uri).split(".").pop()?.toLowerCase() ?? "";
  const fromMime = asset.mimeType?.split("/")[1]?.toLowerCase() ?? "";
  const ext = [fromName, fromMime].find((e) => IMAGE_EXTENSIONS.includes(e)) ?? "jpg";
  const video = ["mp4", "webm", "mov"].includes(ext);
  const type = asset.mimeType ?? (ext === "jpg" || ext === "jpeg" ? "image/jpeg" : `${video ? "video" : "image"}/${ext}`);
  return { uri: asset.uri, name: asset.fileName ?? `imagem.${ext}`, type };
}

export default function Perfil() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const { user, isAdmin, isExpert, refreshMe, logout, updateProfile, changePassword, deleteAccount, setImage, removeImage } =
    useAuth();
  const { myReviews, statuses } = useLibrary();
  // Jogos em destaque (até 3): edição numa tela própria, salva com PUT /users/me/featured
  const [featuredOpen, setFeaturedOpen] = useState(false);
  const [featuredSaving, setFeaturedSaving] = useState(false);
  const [featuredError, setFeaturedError] = useState<string | null>(null);
  const saveFeatured = async (gameIds: string[]) => {
    setFeaturedSaving(true);
    setFeaturedError(null);
    try {
      await api.put("/api/v1/users/me/featured", { game_ids: gameIds });
      await refreshMe();
      setFeaturedOpen(false);
    } catch (e) {
      setFeaturedError(friendlyError(e));
    } finally {
      setFeaturedSaving(false);
    }
  };
  const featuredBadge = (gameId: string) => {
    const rating = myReviews.find((review) => review.gameId === gameId)?.rating;
    return rating ? `★ ${rating}` : listBadge(statuses[gameId]);
  };
  const { slots: badgeSlots } = useBadges();
  const equippedCount = badgeSlots.filter(Boolean).length;
  // ---------- estatísticas ----------
  const [friendsCount, setFriendsCount] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      refreshMe().catch(() => {});
      api
        .get<ApiFriend[]>("/api/v1/friends")
        .then((f) => setFriendsCount(f.length))
        .catch(() => setFriendsCount(null));
    }, [refreshMe])
  );

  // ---------- foto e fundo ----------
  const [uploading, setUploading] = useState<ProfileImage | null>(null);
  const [imageMessage, setImageMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [removeImageOpen, setRemoveImageOpen] = useState<ProfileImage | null>(null);
  // Tela "Ajustar foto": file = imagem nova ainda não enviada; sem file = reajustar a atual
  const [adjust, setAdjust] = useState<{
    kind: ProfileImage;
    uri: string;
    file: LocalFile | null;
    crop: ImageCrop | null;
  } | null>(null);

  // ---------- dados pessoais, notificações e privacidade ----------
  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [notifyFriendRequests, setNotifyFriendRequests] = useState(user?.notifyFriendRequests ?? true);
  const [notifyComments, setNotifyComments] = useState(user?.notifyComments ?? true);
  const [notifyRecommendations, setNotifyRecommendations] = useState(user?.notifyRecommendations ?? false);
  const [privateProfile, setPrivateProfile] = useState(user?.privateProfile ?? false);
  const [hideGameComments, setHideGameComments] = useState(user?.hideGameComments ?? false);
  const [hideLibrary, setHideLibrary] = useState(user?.hideLibrary ?? false);
  // Conta especialista: empresa e área de atuação
  const [company, setCompany] = useState(user?.company ?? "");
  const [expertiseArea, setExpertiseArea] = useState<ExpertArea | null>(user?.expertiseArea ?? null);
  const [profileErrors, setProfileErrors] = useState<{ username?: string; email?: string; emailPassword?: string }>({});
  // Trocar o e-mail pede a senha atual (a API confere)
  const [emailPassword, setEmailPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ text: string; ok: boolean } | null>(null);
  // Os switches de privacidade salvam na hora (sem esperar "Salvar alterações")
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyMessage, setPrivacyMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const savePrivacy = async (next: { private: boolean; comments: boolean; library: boolean }) => {
    const previous = { privateProfile, hideGameComments, hideLibrary };
    // as opções de esconder só valem com o perfil privado: desligar o privado desliga elas também
    const hide = next.private && next.comments;
    const hideLists = next.private && next.library;
    setPrivateProfile(next.private);
    setHideGameComments(hide);
    setHideLibrary(hideLists);
    setPrivacyMessage(null);
    setSavingPrivacy(true);
    try {
      await updateProfile({ private_profile: next.private, hide_game_comments: hide, hide_library: hideLists });
      // TEXTO EDITÁVEL
      const text = !next.private
        ? "Seu perfil está público."
        : hide || hideLists
          ? "Perfil privado ativado, com as opções de esconder escolhidas."
          : "Perfil privado ativado.";
      setPrivacyMessage({ ok: true, text });
    } catch (e) {
      setPrivateProfile(previous.privateProfile);
      setHideGameComments(previous.hideGameComments);
      setHideLibrary(previous.hideLibrary);
      setPrivacyMessage({ ok: false, text: friendlyError(e) });
    } finally {
      setSavingPrivacy(false);
    }
  };

  // ---------- senha ----------
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [passwordMessage, setPasswordMessage] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // ---------- sair / excluir ----------
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  // ---------- site em tela larga: topo largo (ProfileHero) ----------
  const screenLayout = useLayout();
  const wide = screenLayout !== "phone";
  const { getGame } = useGames();
  const scrollRef = useRef<ScrollView>(null);
  // "Editar perfil" rola até "Dados pessoais" (posição da coluna + posição da seção nela)
  const columnY = useRef(0);
  const personalDataY = useRef(0);
  const myRatings = useMemo(() => new Map(myReviews.map((r) => [r.gameId, r.rating])), [myReviews]);
  // Site: só os favoritos que a pessoa escolheu (até 6); as casas que faltam viram "+ Adicionar"
  const favorites = useMemo(
    () => (user?.featuredGameIds ?? []).map((id) => getGame(id)).filter((g): g is Game => !!g).slice(0, MAX_FEATURED),
    [getGame, user?.featuredGameIds]
  );

  if (!user) return null;

  const shownName = user.displayName || user.username;
  const bannerUri = mediaUrl(user.bannerUrl);

  // ---------- ações: foto e fundo ----------
  async function changeImage(kind: ProfileImage) {
    setImageMessage(null);
    const asset = await pickImage();
    if (!asset) return;
    if (isVideo(asset)) return uploadVideo(kind, asset);
    if (asset.fileSize && asset.fileSize > MAX_MB[kind] * 1024 * 1024) {
      setImageMessage({ ok: false, text: `Imagem muito grande (máx. ${MAX_MB[kind]} MB).` });
      return;
    }
    // antes de enviar, a pessoa ajusta o enquadramento
    setAdjust({ kind, uri: asset.uri, file: toLocalFile(asset), crop: null });
  }

  // Vídeo curto (o "GIF" do WhatsApp): vai direto para o servidor, que devolve a imagem
  // animada; o enquadramento fica no padrão e dá para ajustar depois segurando a foto.
  async function uploadVideo(kind: ProfileImage, asset: ImagePicker.ImagePickerAsset) {
    if (asset.fileSize && asset.fileSize > VIDEO_MAX_MB * 1024 * 1024) {
      // TEXTO EDITÁVEL
      setImageMessage({ ok: false, text: `Vídeo muito grande (máx. ${VIDEO_MAX_MB} MB).` });
      return;
    }
    setUploading(kind);
    try {
      await setImage(kind, toLocalFile(asset));
      // TEXTO EDITÁVEL
      setImageMessage({
        ok: true,
        text: `${kind === "avatar" ? "Foto atualizada" : "Fundo atualizado"}. Segure a imagem para ajustar o enquadramento.`,
      });
    } catch (e) {
      setImageMessage({ ok: false, text: friendlyError(e) });
    } finally {
      setUploading(null);
    }
  }

  // Segurar a foto ou o fundo: reajustar a imagem que já está no perfil
  function adjustCurrent(kind: ProfileImage) {
    const url = mediaUrl(kind === "avatar" ? user?.avatarUrl ?? null : user?.bannerUrl ?? null);
    if (!url) return;
    setImageMessage(null);
    setAdjust({ kind, uri: url, file: null, crop: kind === "avatar" ? user?.avatarCrop ?? null : user?.bannerCrop ?? null });
  }

  async function saveAdjust(crop: ImageCrop) {
    if (!adjust) return;
    const { kind, file } = adjust;
    setUploading(kind);
    try {
      // imagem nova: envia primeiro (a API zera o enquadramento) e depois guarda o novo
      if (file) await setImage(kind, file);
      await updateProfile(kind === "avatar" ? { avatar_crop: crop } : { banner_crop: crop });
      setAdjust(null);
      // TEXTO EDITÁVEL
      setImageMessage({ ok: true, text: kind === "avatar" ? "Foto atualizada." : "Fundo atualizado." });
    } catch (e) {
      setAdjust(null);
      setImageMessage({ ok: false, text: friendlyError(e) });
    } finally {
      setUploading(null);
    }
  }

  async function confirmRemoveImage() {
    const kind = removeImageOpen;
    setRemoveImageOpen(null);
    if (!kind) return;
    setUploading(kind);
    try {
      await removeImage(kind);
      setImageMessage(null);
    } catch (e) {
      setImageMessage({ ok: false, text: friendlyError(e) });
    } finally {
      setUploading(null);
    }
  }

  // ---------- ações: salvar perfil ----------
  async function saveProfile() {
    const errors: typeof profileErrors = {};
    const cleanUsername = username.trim();
    if (cleanUsername.length < 3 || /\s/.test(cleanUsername))
      errors.username = "Use pelo menos 3 caracteres, sem espaços.";
    if (!EMAIL_REGEX.test(email.trim())) errors.email = "Informe um e-mail válido.";
    // a API guarda o e-mail em minúsculas: mudar só a maiúscula não é trocar
    const emailChanged = email.trim().toLowerCase() !== (user?.email ?? "").toLowerCase();
    if (emailChanged && !emailPassword) errors.emailPassword = "Informe sua senha atual para trocar o e-mail.";
    setProfileErrors(errors);
    setSaveMessage(null);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      await updateProfile({
        display_name: displayName,
        username: cleanUsername,
        email: email.trim(),
        ...(emailChanged ? { current_password: emailPassword } : {}),
        bio,
        notify_friend_requests: notifyFriendRequests,
        notify_comments: notifyComments,
        notify_recommendations: notifyRecommendations,
        private_profile: privateProfile,
        hide_game_comments: privateProfile && hideGameComments,
        hide_library: privateProfile && hideLibrary,
        // Só conta especialista (a API recusa esses campos para conta normal)
        ...(isExpert ? { company: company.trim() } : {}),
        ...(isExpert && expertiseArea ? { expertise_area: expertiseArea } : {}),
      });
      setEmailPassword("");
      setSaveMessage({ ok: true, text: "Alterações salvas." });
    } catch (e) {
      const text = friendlyError(e);
      if (text.includes("nome de usuário")) setProfileErrors({ username: text });
      else if (text.includes("senha atual")) setProfileErrors({ emailPassword: text });
      else if (text.includes("e-mail")) setProfileErrors({ email: text });
      setSaveMessage({ ok: false, text });
    } finally {
      setSaving(false);
    }
  }

  // ---------- ações: senha ----------
  async function submitPassword() {
    const errors: typeof passwordErrors = {};
    if (!currentPassword) errors.current = "Informe sua senha atual.";
    if (newPassword.length < 8) errors.next = "A nova senha precisa ter pelo menos 8 caracteres.";
    else if (!/\d/.test(newPassword) || !/[A-Za-z]/.test(newPassword))
      errors.next = "Use letras e números na nova senha.";
    else if (newPassword === currentPassword) errors.next = "A nova senha deve ser diferente da atual.";
    if (confirmPassword !== newPassword) errors.confirm = "A confirmação não é igual à nova senha.";
    setPasswordErrors(errors);
    setPasswordMessage("");
    if (Object.keys(errors).length > 0) return;

    setChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage("Senha alterada com sucesso.");
      // TEXTO EDITÁVEL
      showNotice("Senha alterada com sucesso", "Os outros aparelhos conectados à sua conta foram desconectados.");
    } catch (e) {
      const text = friendlyError(e);
      if (text === "Senha atual incorreta.") setPasswordErrors({ current: text });
      else setPasswordErrors({ next: text });
    } finally {
      setChangingPassword(false);
    }
  }

  // ---------- ações: excluir conta ----------
  function closeDelete() {
    setDeleteOpen(false);
    setDeleteText("");
    setDeletePassword("");
    setDeleteError("");
  }

  async function submitDelete() {
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteAccount(deletePassword); // sucesso faz logout → o app volta para o login
    } catch (e) {
      setDeleteError(e instanceof ApiError && e.status === 400 ? "Senha incorreta." : friendlyError(e));
      setDeleting(false);
    }
  }

  const since = memberSince(user.createdAt);
  const expertTag = isExpert ? (
    <View style={[styles.expertTag, { backgroundColor: colors.accent, alignSelf: "flex-start" }]}>
      <Ionicons name="ribbon-outline" size={12} color={colors.onAccent} />
      <Text style={[styles.expertTagText, { color: colors.onAccent }]}>
        Especialista{user.expertiseArea ? ` · ${EXPERT_AREA_LABELS[user.expertiseArea]}` : ""}
      </Text>
    </View>
  ) : null;

  return (
    <Screen webFullWidth={wide}>
      <TopBar />

      <ScrollView ref={scrollRef} contentContainerStyle={wide ? styles.wideContent : styles.content} keyboardShouldPersistTaps="handled">
        {/* ================= SITE EM TELA LARGA: TOPO LARGO ================= */}
        {wide && (
          <ProfileHero
            layout={screenLayout}
            bannerUri={bannerUri}
            bannerCrop={user.bannerCrop}
            onChangeBanner={() => changeImage("banner")}
            onAdjustBanner={user.bannerUrl ? () => adjustCurrent("banner") : undefined}
            avatarUrl={user.avatarUrl}
            avatarCrop={user.avatarCrop}
            borderId={user.borderId}
            onChangeAvatar={() => changeImage("avatar")}
            onAdjustAvatar={user.avatarUrl ? () => adjustCurrent("avatar") : undefined}
            uploading={uploading}
            name={shownName}
            nameStyleId={user.nameStyleId}
            // TEXTO EDITÁVEL
            subtitle={`@${user.username}${since ? ` · desde ${since}` : ""}`}
            tags={expertTag}
            bio={user.bio}
            badges={badgeSlots.filter((id): id is string => !!id)}
            stats={[
              { value: myReviews.length, label: "Avaliações" },
              isExpert
                ? { value: user.followersCount, label: "Seguidores" }
                : { value: Object.keys(statuses).length, label: "Na minha lista" },
              ...(isExpert ? [] : [{ value: friendsCount ?? "–", label: "Amigos" }]),
            ]}
            actions={
              <>
                <ProfileHeroButton
                  // TEXTO EDITÁVEL
                  label={isExpert ? "Ver como meus seguidores me veem" : "Ver como os outros me veem"}
                  icon="eye-outline"
                  onPress={() => router.push(`/perfil-publico/${user.id}`)}
                />
                <ProfileHeroButton
                  label="Editar perfil"
                  icon="create-outline"
                  filled
                  onPress={() => scrollRef.current?.scrollTo({ y: columnY.current + personalDataY.current, animated: true })}
                />
              </>
            }
            featured={favorites}
            addSlots={MAX_FEATURED - favorites.length}
            statuses={statuses}
            ratingFor={(gameId) => myRatings.get(gameId)}
            onOpenGame={(gameId) => router.push(`/jogo/${gameId}`)}
            onEditFeatured={() => setFeaturedOpen(true)}
          />
        )}

        <View style={wide ? styles.wideColumn : undefined} onLayout={(e) => (columnY.current = e.nativeEvent.layout.y)}>
        {/* ================= CABEÇALHO: FUNDO + FOTO ================= */}
        {!wide && (
        <View style={[styles.headerCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => changeImage("banner")}
            // segurar ajusta (ou remove) o fundo atual
            onLongPress={user.bannerUrl ? () => adjustCurrent("banner") : undefined}
            disabled={!!uploading}
          >
            <View style={[styles.banner, { backgroundColor: colors.pillActive }]}>
              {bannerUri ? (
                <CroppedImage uri={bannerUri} crop={user.bannerCrop} />
              ) : (
                <View style={styles.bannerEmpty}>
                  <Ionicons name="image-outline" size={22} color="#FFFFFF" />
                  {/* TEXTO EDITÁVEL */}
                  <Text style={styles.bannerHint}>Toque para adicionar um fundo</Text>
                </View>
              )}
              {uploading === "banner" && <ActivityIndicator color="#FFFFFF" style={styles.spinner} />}
            </View>
          </TouchableOpacity>

          <View style={styles.identity}>
            <View style={styles.photoRow}>
            <TouchableOpacity
              onPress={() => changeImage("avatar")}
              // segurar ajusta (ou remove) a foto atual
              onLongPress={user.avatarUrl ? () => adjustCurrent("avatar") : undefined}
              activeOpacity={0.85}
              disabled={!!uploading}
            >
              <AvatarWithBorder
                avatarUrl={user.avatarUrl}
                crop={user.avatarCrop}
                name={shownName}
                size={84}
                borderId={user.borderId}
                borderColor={colors.card}
              />
              <View style={[styles.cameraBadge, { backgroundColor: colors.accent, borderColor: colors.card }]}>
                {uploading === "avatar" ? (
                  <ActivityIndicator size="small" color={colors.onAccent} />
                ) : (
                  <Ionicons name="camera" size={13} color={colors.onAccent} />
                )}
              </View>
            </TouchableOpacity>
            {/* EDITAR — leva aos dados pessoais, mais abaixo nesta tela */}
            <TouchableOpacity
              onPress={() => scrollRef.current?.scrollTo({ y: columnY.current + personalDataY.current, animated: true })}
              style={[styles.editButton, { borderColor: colors.accent }]}
              accessibilityRole="button"
              accessibilityLabel="Editar perfil"
            >
              <Ionicons name="create-outline" size={14} color={colors.accent} />
              {/* TEXTO EDITÁVEL */}
              <Text style={[styles.editText, { color: colors.accent }]} maxFontSizeMultiplier={1.3}>
                Editar
              </Text>
            </TouchableOpacity>
            </View>

            <View style={styles.nameRow}>
              {/* Nome com o estilo escolhido na loja (Nomes) */}
              <StyledName text={shownName} styleId={user.nameStyleId} scale={0.55} style={styles.styledName} />
              {isAdmin && (
                <View style={[styles.badge, { borderColor: colors.accent }]}>
                  <Ionicons name="shield-checkmark" size={11} color={colors.accent} />
                  <Text style={{ fontSize: 10, color: colors.accent, fontWeight: "600" }}>ADMIN</Text>
                </View>
              )}
            </View>
            {/* TAG ESPECIALISTA — só aparece para contas especialistas. Texto/ícone editáveis aqui. */}
            {expertTag}
            <Text style={{ fontSize: 12, color: colors.textSecondary }}>@{user.username}</Text>
            {/* ID da conta (selecionável): o admin usa para tornar a conta especialista */}
            <Text selectable style={{ fontSize: 10, color: colors.textSecondary, marginTop: 2 }}>
              ID da conta: {user.id}
            </Text>
            {user.bio ? <Text style={[styles.bio, { color: colors.textPrimary }]}>{user.bio}</Text> : null}

            <View style={styles.stats}>
              <Stat value={myReviews.length} label="Avaliações" />
              {isExpert ? (
                // Conta especialista: seguidores no lugar de "Na minha lista"
                <Stat value={user.followersCount} label="Seguidores" />
              ) : (
                <Stat value={Object.keys(statuses).length} label="Na minha lista" />
              )}
              {/* Especialista não tem amigos (só seguidores) */}
              {!isExpert && <Stat value={friendsCount ?? "–"} label="Amigos" />}
            </View>
          </View>
        </View>
        )}

        {/* FOTO E FUNDO — toque para trocar, segure para ajustar ou remover. TEXTO EDITÁVEL */}
        <Text style={[styles.helper, styles.imageHint, { color: colors.textSecondary }]}>
          Toque na foto ou no fundo para trocar e segure para ajustar ou remover. PNG, JPG, WebP ou GIF animado (foto até{" "}
          {MAX_MB.avatar} MB, fundo até {MAX_MB.banner} MB).
        </Text>
        {imageMessage && (
          <Text style={[styles.feedback, styles.imageHint, { color: imageMessage.ok ? colors.accent : colors.danger }]}>
            {imageMessage.text}
          </Text>
        )}

        {/* ATALHO DE NAVEGAÇÃO — ver o próprio perfil como os outros veem (tela /perfil-publico/[id]).
            O pedido para virar especialista fica mais abaixo, depois dos dados pessoais. TEXTO EDITÁVEL */}
        {!wide && (
        <TouchableOpacity
          onPress={() => router.push(`/perfil-publico/${user.id}`)}
          style={[styles.outlineButton, { borderColor: colors.accent, marginBottom: 12 }]}
        >
          <Ionicons name="eye-outline" size={15} color={colors.accent} style={{ marginRight: 6 }} />
          <Text style={{ fontSize: 12, color: colors.accent, fontWeight: "600" }}>
            {isExpert ? "Ver como meus seguidores me veem" : "Ver como os outros me veem"}
          </Text>
        </TouchableOpacity>
        )}

        {/* ================= BADGES EQUIPADAS (até 6) ================= */}
        <SectionCard title={`Minhas badges (${equippedCount}/${MAX_SLOTS})`} icon="ribbon-outline"
          // TEXTO EDITÁVEL — no celular, "Trocar" fica no título
          action={wide ? undefined : { label: "Trocar", onPress: () => router.push("/badges") }}
        >
          <BadgeSlots slots={badgeSlots} onPressSlot={() => router.push("/badges")} />
          {wide && (
          <View style={styles.badgeButtons}>
            <TouchableOpacity
              onPress={() => router.push("/badges")}
              style={[styles.outlineButton, styles.badgeButton, { borderColor: colors.accent }]}
            >
              <Ionicons name="color-wand-outline" size={15} color={colors.accent} style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 12, color: colors.accent, fontWeight: "600" }}>Equipar badges</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push("/loja")}
              style={[styles.outlineButton, styles.badgeButton, { borderColor: colors.accent }]}
            >
              <Ionicons name="bag-handle-outline" size={15} color={colors.accent} style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 12, color: colors.accent, fontWeight: "600" }}>Ir para a loja</Text>
            </TouchableOpacity>
          </View>
          )}
        </SectionCard>

        {/* ================= EM DESTAQUE (jogos favoritos) ================= */}
        {!wide && (
        <View style={styles.featured}>
          <FeaturedGames
            gameIds={user.featuredGameIds}
            badgeFor={featuredBadge}
            onOpenGame={(gameId) => router.push(`/jogo/${gameId}`)}
            onEdit={() => setFeaturedOpen(true)}
          />
        </View>
        )}

        {/* ================= PERSONALIZAÇÃO (tema, borda e nome) ================= */}
        <SectionCard title="Personalização" icon="color-palette-outline">
          {/* TEXTO EDITÁVEL */}
          <Text style={[styles.helper, { color: colors.textSecondary }]}>
            Tema: {THEMES.find((t) => t.id === (user.themeId ?? "uv"))?.name ?? "Ultravioleta"} · Borda:{" "}
            {BORDERS.find((b) => b.id === user.borderId)?.name ?? "nenhuma"} · Nome:{" "}
            {NAME_STYLES.find((n) => n.id === (user.nameStyleId ?? "padrao"))?.name ?? "Padrão"}
          </Text>
          <View style={styles.badgeButtons}>
            <TouchableOpacity
              onPress={() => router.push("/personalizar")}
              style={[styles.outlineButton, styles.badgeButton, { borderColor: colors.accent }]}
            >
              <Ionicons name="color-palette-outline" size={15} color={colors.accent} style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 12, color: colors.accent, fontWeight: "600" }}>Personalizar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push("/loja")}
              style={[styles.outlineButton, styles.badgeButton, { borderColor: colors.accent }]}
            >
              <Ionicons name="bag-handle-outline" size={15} color={colors.accent} style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 12, color: colors.accent, fontWeight: "600" }}>Ir para a loja</Text>
            </TouchableOpacity>
          </View>
        </SectionCard>

        {/* ================= 2. DADOS PESSOAIS ================= */}
        <View onLayout={(e) => (personalDataY.current = e.nativeEvent.layout.y)} />
        <SectionCard title="Dados pessoais" icon="person-outline">
          <ProfileField
            label="Nome de exibição"
            value={displayName}
            onChangeText={setDisplayName}
            maxLength={60}
            autoCapitalize="words"
            placeholder={user.username}
            helper="Aparece no seu perfil. Em branco, mostra o nome de usuário."
          />
          <ProfileField
            label="Nome de usuário"
            value={username}
            onChangeText={setUsername}
            error={profileErrors.username}
            maxLength={50}
            helper="É assim que seus amigos encontram você."
            placeholder="usuario"
          />
          <ProfileField
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            error={profileErrors.email}
            keyboardType="email-address"
            placeholder="voce@email.com"
          />
          {/* Só aparece quando o e-mail foi alterado: a API pede a senha atual */}
          {email.trim().toLowerCase() !== user.email.toLowerCase() && (
            <ProfileField
              label="Senha atual"
              value={emailPassword}
              onChangeText={setEmailPassword}
              error={profileErrors.emailPassword}
              isPassword
              // TEXTO EDITÁVEL
              helper="Para trocar o e-mail, confirme sua senha."
              placeholder="Sua senha"
            />
          )}
          {/* CONTA ESPECIALISTA — empresa e área de atuação (opções da caixa em EXPERT_AREAS, src/types) */}
          {isExpert && (
            <>
              <ProfileField
                label="Empresa"
                value={company}
                onChangeText={setCompany}
                maxLength={80}
                autoCapitalize="words"
                placeholder="Onde você trabalha (opcional)"
              />
              <SelectField<ExpertArea>
                label="Área de atuação"
                placeholder="Selecione sua área"
                value={expertiseArea}
                options={EXPERT_AREAS}
                onChange={setExpertiseArea}
              />
            </>
          )}
          <ProfileField
            label="Bio"
            value={bio}
            onChangeText={setBio}
            multiline
            maxLength={160}
            autoCapitalize="sentences"
            helper={`${bio.length}/160`}
            style={{ minHeight: 60, textAlignVertical: "top" }}
            placeholder="Conte um pouco sobre você e os jogos que curte"
          />
        </SectionCard>

        {/* PEDIDO DE ESPECIALISTA — conta normal abre a tela /pedir-especialista. TEXTO EDITÁVEL */}
        {user?.role === "user" && (
          <TouchableOpacity
            onPress={() => router.push("/pedir-especialista")}
            style={[styles.outlineButton, { borderColor: colors.accent, marginBottom: 12 }]}
          >
            <Ionicons name="ribbon-outline" size={15} color={colors.accent} style={{ marginRight: 6 }} />
            <Text style={{ fontSize: 12, color: colors.accent, fontWeight: "600" }}>Quero ser especialista</Text>
          </TouchableOpacity>
        )}

        {/* ================= 3. NOTIFICAÇÕES ================= */}
        <SectionCard title="Notificações" icon="notifications-outline">
          <SwitchRow label="Solicitações de amizade" value={notifyFriendRequests} onChange={setNotifyFriendRequests} />
          <SwitchRow label="Comentários nas minhas avaliações" value={notifyComments} onChange={setNotifyComments} />
          <SwitchRow label="Recomendações de jogos" value={notifyRecommendations} onChange={setNotifyRecommendations} />
          {/* TEXTO EDITÁVEL */}
          <Text style={[styles.helper, { color: colors.textSecondary }]}>
            Suas escolhas ficam salvas; o envio de notificações chega numa próxima versão.
          </Text>
        </SectionCard>

        {/* ================= 4. PRIVACIDADE ================= */}
        {/* "Perfil privado": removido para a conta especialista (perfil sempre público) */}
        {!isExpert && (
          <SectionCard title="Privacidade" icon="shield-checkmark-outline">
            {/* TEXTO EDITÁVEL */}
            <SwitchRow
              label="Perfil privado"
              value={privateProfile}
              onChange={(value) => savePrivacy({ private: value, comments: hideGameComments, library: hideLibrary })}
              disabled={savingPrivacy}
            />
            {/* TEXTO EDITÁVEL */}
            <Text style={[styles.helper, { color: colors.textSecondary }]}>
              Quem não é seu amigo não vê sua bio nem os comentários do seu perfil. Foto, fundo,
              nome e badges continuam aparecendo.
            </Text>
            {/* TEXTO EDITÁVEL */}
            <SwitchRow
              label="Esconder também meus comentários nas páginas de jogos"
              value={privateProfile && hideGameComments}
              onChange={(value) => savePrivacy({ private: true, comments: value, library: hideLibrary })}
              disabled={!privateProfile || savingPrivacy}
            />
            {/* TEXTO EDITÁVEL */}
            <Text style={[styles.helper, { color: colors.textSecondary }]}>
              {privateProfile
                ? "Seus comentários somem dos jogos e do feed para quem não é seu amigo. Sua nota continua contando na média do jogo."
                : "Ligue o perfil privado para usar esta opção."}
            </Text>
            {/* TEXTO EDITÁVEL */}
            <SwitchRow
              label="Esconder minhas listas"
              value={privateProfile && hideLibrary}
              onChange={(value) => savePrivacy({ private: true, comments: hideGameComments, library: value })}
              disabled={!privateProfile || savingPrivacy}
            />
            {/* TEXTO EDITÁVEL */}
            <Text style={[styles.helper, { color: colors.textSecondary }]}>
              {privateProfile
                ? "Quem não é seu amigo não vê suas listas (Jogando, Zerados, Quero jogar e Não gostei)."
                : "Ligue o perfil privado para usar esta opção."}
            </Text>
            {privacyMessage && (
              <Text style={[styles.helper, { color: privacyMessage.ok ? colors.accent : colors.danger }]}>
                {privacyMessage.text}
              </Text>
            )}
          </SectionCard>
        )}

        {/* ================= SALVAR ================= */}
        {saveMessage && (
          <Text style={[styles.feedback, styles.center, { color: saveMessage.ok ? colors.accent : colors.danger }]}>
            {saveMessage.text}
          </Text>
        )}
        <TouchableOpacity
          onPress={saveProfile}
          disabled={saving}
          style={[styles.primaryButton, { backgroundColor: colors.accent, opacity: saving ? 0.7 : 1 }]}
        >
          {saving ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <Text style={{ fontSize: 13, color: colors.onAccent, fontWeight: "700" }}>Salvar alterações</Text>
          )}
        </TouchableOpacity>

        {/* ================= 5. SENHA ================= */}
        <SectionCard title="Alterar senha" icon="lock-closed-outline">
          <ProfileField
            label="Senha atual"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            error={passwordErrors.current}
            isPassword
          />
          <ProfileField
            label="Nova senha"
            value={newPassword}
            onChangeText={setNewPassword}
            error={passwordErrors.next}
            helper="Mínimo de 8 caracteres, com letras e números."
            isPassword
          />
          <ProfileField
            label="Confirmar nova senha"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            error={passwordErrors.confirm}
            isPassword
          />
          {passwordMessage ? (
            <Text style={[styles.feedback, { color: colors.accent }]}>{passwordMessage}</Text>
          ) : null}
          <TouchableOpacity
            onPress={submitPassword}
            disabled={changingPassword}
            style={[styles.outlineButton, { borderColor: colors.accent }]}
          >
            {changingPassword ? (
              <ActivityIndicator color={colors.accent} />
            ) : (
              <Text style={{ fontSize: 12, color: colors.accent, fontWeight: "600" }}>Atualizar senha</Text>
            )}
          </TouchableOpacity>
        </SectionCard>

        {/* ================= 6. SESSÃO / ZONA DE PERIGO ================= */}
        <TouchableOpacity
          onPress={() => setLogoutOpen(true)}
          style={[styles.outlineButton, { borderColor: colors.cardBorder, marginBottom: 16 }]}
        >
          <Ionicons name="log-out-outline" size={15} color={colors.textPrimary} style={{ marginRight: 6 }} />
          <Text style={{ fontSize: 12, color: colors.textPrimary }}>Sair da conta</Text>
        </TouchableOpacity>

        <SectionCard title="Zona de perigo" icon="warning-outline" danger>
          <Text style={[styles.helper, { color: colors.textSecondary, marginBottom: 10 }]}>
            Excluir a conta apaga seu perfil, suas avaliações, sua lista e suas amizades. Essa ação não pode
            ser desfeita.
          </Text>
          <TouchableOpacity
            onPress={() => setDeleteOpen(true)}
            style={[styles.outlineButton, { borderColor: colors.danger }]}
          >
            <Ionicons name="trash-outline" size={15} color={colors.danger} style={{ marginRight: 6 }} />
            <Text style={{ fontSize: 12, color: colors.danger, fontWeight: "600" }}>Excluir minha conta</Text>
          </TouchableOpacity>
        </SectionCard>
        </View>
      </ScrollView>
      <BottomTabs />

      {/* ================= MODAIS DE CONFIRMAÇÃO ================= */}
      <ConfirmModal
        visible={removeImageOpen !== null}
        title={removeImageOpen === "banner" ? "Remover fundo?" : "Remover foto?"}
        message={
          removeImageOpen === "banner"
            ? "Seu perfil voltará ao fundo padrão."
            : "Seu perfil voltará a exibir suas iniciais."
        }
        confirmLabel="Remover"
        danger
        onCancel={() => setRemoveImageOpen(null)}
        onConfirm={confirmRemoveImage}
      />

      <ConfirmModal
        visible={logoutOpen}
        title="Sair da conta?"
        message="Você precisará entrar novamente para acessar suas avaliações."
        confirmLabel="Sair"
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          logout(); // o _layout.tsx leva para a tela de login
        }}
      />

      <ConfirmModal
        visible={deleteOpen}
        title="Excluir conta definitivamente?"
        message={`Para confirmar, digite ${DELETE_WORD} e sua senha.`}
        confirmLabel={deleting ? "Excluindo..." : "Excluir"}
        danger
        confirmDisabled={deleting || deleteText.trim().toUpperCase() !== DELETE_WORD || !deletePassword}
        onCancel={closeDelete}
        onConfirm={submitDelete}
      >
        <ProfileField
          label="Confirmação"
          value={deleteText}
          onChangeText={setDeleteText}
          autoCapitalize="characters"
          placeholder={DELETE_WORD}
        />
        <ProfileField
          label="Senha"
          value={deletePassword}
          onChangeText={setDeletePassword}
          error={deleteError}
          isPassword
        />
      </ConfirmModal>
      <FeaturedPicker
        visible={featuredOpen}
        initial={user.featuredGameIds}
        saving={featuredSaving}
        error={featuredError}
        onCancel={() => setFeaturedOpen(false)}
        onSave={saveFeatured}
      />
      <ImageAdjustModal
        visible={!!adjust}
        kind={adjust?.kind ?? "avatar"}
        uri={adjust?.uri ?? null}
        initialCrop={adjust?.crop ?? null}
        saving={!!uploading}
        onCancel={() => setAdjust(null)}
        onSave={saveAdjust}
        onRemove={
          adjust && !adjust.file
            ? () => {
                const kind = adjust.kind;
                setAdjust(null);
                setRemoveImageOpen(kind);
              }
            : undefined
        }
      />
    </Screen>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

type SwitchRowProps = { label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean };

function SwitchRow({ label, value, onChange, disabled = false }: SwitchRowProps) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.switchRow, disabled && { opacity: 0.5 }]}>
      <Text style={{ flex: 1, fontSize: 12, color: colors.textPrimary, marginRight: 10 }}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: colors.cardBorder, true: colors.accent }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, paddingBottom: 32 },
  // site em tela larga: topo largo e, embaixo, as seções numa coluna centralizada
  wideContent: { paddingBottom: 48 },
  wideColumn: { width: "100%", maxWidth: 760, alignSelf: "center", paddingHorizontal: 16, paddingTop: 28 },
  headerCard: { borderWidth: 1, borderRadius: 12, overflow: "hidden", marginBottom: 12 },
  // Fundo na proporção BANNER_RATIO (3:2, a mesma da tela "Ajustar fundo")
  banner: { aspectRatio: BANNER_RATIO, justifyContent: "center", alignItems: "center", overflow: "hidden" },
  // marginBottom: sobe o conteúdo acima da parte do fundo coberta pela foto (42 = metade do avatar)
  bannerEmpty: { alignItems: "center", gap: 4, opacity: 0.85, marginBottom: 42 },
  bannerHint: { color: "#FFFFFF", fontSize: 11 },
  spinner: { position: "absolute" },
  photoRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  editText: { fontSize: 12, fontWeight: "700", paddingVertical: 1 },
  identity: { paddingHorizontal: 16, paddingBottom: 16, marginTop: -42 },
  cameraBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8, maxWidth: "100%" },
  styledName: { flexShrink: 1, maxWidth: 260 },
  featured: { marginBottom: 12 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  expertTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 4,
    marginBottom: 2,
  },
  expertTagText: { fontSize: 10, color: "#FFFFFF", fontWeight: "700" },
  bio: { fontSize: 12, marginTop: 8, lineHeight: 17 },
  stats: { flexDirection: "row", justifyContent: "space-around", alignSelf: "stretch", marginTop: 14 },
  stat: { alignItems: "center" },
  statValue: { fontSize: 18, fontWeight: "700" },
  statLabel: { fontSize: 11 },
  helper: { fontSize: 11, lineHeight: 16 },
  imageHint: { marginHorizontal: 4, marginBottom: 8 },
  feedback: { fontSize: 11, marginTop: 6, marginBottom: 6 },
  center: { textAlign: "center" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 6 },
  outlineButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
  },
  primaryButton: { alignItems: "center", justifyContent: "center", borderRadius: 8, paddingVertical: 12, marginBottom: 16 },
  badgeButtons: { flexDirection: "row", gap: 8, marginTop: 4 },
  badgeButton: { flex: 1 },
});
