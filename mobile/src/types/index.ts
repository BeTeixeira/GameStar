// ============================================================
// TIPOS DO APP + formatos de resposta da API e funções de conversão.
// ============================================================

export type UserRole = "admin" | "moderator" | "user";

// Tipo de conta escolhido no cadastro: normal ou especialista
export type AccountType = "normal" | "especialista";

// TEXTO EDITÁVEL — opções da "Área de atuação" (caixa de seleção do cadastro e do perfil).
// Para adicionar uma área, inclua mais um item aqui e acrescente o valor em ExpertArea.
export type ExpertArea = "influencer" | "jornalista" | "dev" | "empresa";
export const EXPERT_AREAS: { value: ExpertArea; label: string }[] = [
  { value: "influencer", label: "Influencer" },
  { value: "jornalista", label: "Jornalista" },
  { value: "dev", label: "Dev" },
  { value: "empresa", label: "Empresa" },
];
export const EXPERT_AREA_LABELS = Object.fromEntries(EXPERT_AREAS.map((a) => [a.value, a.label])) as Record<
  ExpertArea,
  string
>;

// Enquadramento de uma foto ou fundo (GET/PATCH /users/me): x e y de -1 a 1 (0 = centro),
// zoom 1 = preenche o quadro; menor que 1 mostra a imagem inteira. Veja src/utils/crop.ts.
export type ImageCrop = { x: number; y: number; zoom: number };

export type AuthUser = {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  createdAt: string | null; // data de criação da conta ("desde dez/2026" no perfil do site)
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null; // caminho relativo na API; use mediaUrl() para exibir
  bannerUrl: string | null;
  avatarCrop: ImageCrop | null; // enquadramento escolhido em "Ajustar foto" (null = centralizada)
  bannerCrop: ImageCrop | null;
  // Personalização equipada (null = padrão do app): ids de src/data/temas.ts e personalizacao.ts
  themeId: string | null;
  borderId: string | null;
  nameStyleId: string | null;
  notifyFriendRequests: boolean;
  notifyComments: boolean;
  notifyRecommendations: boolean;
  privateProfile: boolean;
  hideGameComments: boolean; // só vale com privateProfile
  hideLibrary: boolean; // só vale com privateProfile: esconde as listas de quem não é amigo
  featuredGameIds: string[]; // até 3 jogos em destaque, na ordem
  // Conta especialista (company e expertiseArea só existem para ela)
  accountType: AccountType;
  company: string | null;
  expertiseArea: ExpertArea | null;
  followersCount: number;
  isMuted: boolean;
};

// Resposta de GET/PATCH /api/v1/users/me
export type ApiMe = {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  created_at?: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  avatar_crop?: ImageCrop | null; // APIs antigas não mandam
  banner_crop?: ImageCrop | null;
  theme_id?: string | null; // personalização equipada (APIs antigas não mandam)
  border_id?: string | null;
  name_style_id?: string | null;
  notify_friend_requests: boolean;
  notify_comments: boolean;
  notify_recommendations: boolean;
  private_profile: boolean;
  hide_game_comments?: boolean; // APIs antigas não mandam
  hide_library?: boolean;
  featured_game_ids?: string[];
  account_type: AccountType;
  company: string | null;
  expertise_area: ExpertArea | null;
  followers_count: number;
  is_muted?: boolean;
};

export function mapApiMe(u: ApiMe): AuthUser {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    role: u.role,
    displayName: u.display_name,
    bio: u.bio,
    avatarUrl: u.avatar_url,
    bannerUrl: u.banner_url,
    avatarCrop: u.avatar_crop ?? null,
    bannerCrop: u.banner_crop ?? null,
    themeId: u.theme_id ?? null,
    borderId: u.border_id ?? null,
    nameStyleId: u.name_style_id ?? null,
    notifyFriendRequests: u.notify_friend_requests,
    notifyComments: u.notify_comments,
    notifyRecommendations: u.notify_recommendations,
    privateProfile: u.private_profile,
    hideGameComments: u.hide_game_comments ?? false,
    hideLibrary: u.hide_library ?? false,
    featuredGameIds: u.featured_game_ids ?? [],
    createdAt: u.created_at ?? null,
    accountType: u.account_type ?? "normal",
    company: u.company,
    expertiseArea: u.expertise_area,
    followersCount: u.followers_count ?? 0,
    isMuted: u.is_muted ?? false,
  };
}

export type Game = {
  id: string;
  title: string;
  genre: string;
  category: string; // categoria principal da planilha ("" se ainda não tem)
  styles: string[]; // até 3 estilos da planilha
  platforms: string[]; // códigos de src/data/plataformas.ts (Steam, Xbox, Switch...)
  developer: string;
  year: number | null;
  description: string;
  image: { uri: string } | null; // capa vinda de cover_image_url
  screenshots: string[]; // fotos da galeria da página do jogo
  steamAppId: number | null; // número do jogo na Steam (arte larga do site, veja src/utils/heroArt.ts)
  releaseDate: string | null; // AAAA-MM-DD (o "Lançamento" do catálogo no site)
};

export type Review = {
  id: string;
  userId: string;
  gameId: string;
  author: string; // nome de exibição, ou @username se não tiver
  isExpert: boolean; // autor é conta especialista (selo + entra na "Nota especialista")
  expertiseArea: ExpertArea | null;
  rating: number; // 1–5 estrelas
  body: string;
  date: string; // AAAA-MM-DD
  title: string | null;
  pros: string | null;
  cons: string | null;
  pinned: boolean;
  gameTitle: string | null;
  gameCover: string | null;
  avatarUrl: string | null;
  avatarCrop: ImageCrop | null;
  isSpoiler: boolean; // texto escondido até a pessoa tocar
  likeCount: number; // curtidas ("útil")
  likedByMe: boolean;
};

// ── Formatos de resposta da API ────────────────────────

export type ApiUser = {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  display_name: string | null;
  account_type: AccountType;
  expertise_area: ExpertArea | null;
  followers_count: number;
  avatar_url: string | null;
  bio: string | null;
  company: string | null;
  is_muted: boolean;
  deactivated_by_role: string | null;
};

// Resposta de GET /api/v1/users/{id}: campos de moderação só vêm para quem modera
export type ApiPublicProfile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  banner_url?: string | null; // fundo do perfil (APIs antigas não mandam)
  avatar_crop?: ImageCrop | null; // enquadramentos (APIs antigas não mandam)
  banner_crop?: ImageCrop | null;
  theme_id?: string | null; // personalização equipada (APIs antigas não mandam)
  border_id?: string | null;
  name_style_id?: string | null;
  bio: string | null;
  account_type: AccountType;
  expertise_area: ExpertArea | null;
  company: string | null;
  followers_count: number;
  role: UserRole;
  is_active: boolean | null;
  is_muted: boolean | null;
  deactivated_by_role: string | null;
  // true = perfil privado e você não é amigo: bio e comentários escondidos (APIs antigas não mandam)
  content_hidden?: boolean;
  library_hidden?: boolean; // perfil privado com as listas escondidas (APIs antigas não mandam)
  featured_game_ids?: string[];
};

// Item de GET /api/v1/reviews/game/{id}/ratings: só a nota (escala 1–10), sem o autor
export type ApiGameRating = { rating: number; is_expert: boolean };

// Resposta de POST/DELETE /api/v1/users/{id}/follow
export type ApiFollowStatus = {
  user_id: string;
  following: boolean;
  followers_count: number;
};

export type ApiGame = {
  id: string;
  title: string;
  genre: string | null;
  category?: string | null; // APIs antigas não mandam
  styles?: string[];
  platforms?: string[]; // APIs antigas não mandam
  developer: string | null;
  release_date: string | null;
  description: string | null;
  cover_image_url: string | null;
  screenshots?: string[];
  steam_app_id?: number | null; // número do jogo na Steam (APIs antigas não mandam)
  igdb_id?: number | null; // número do jogo no IGDB (APIs antigas não mandam)
  created_at: string;
};

// Um resultado de GET /api/v1/games/igdb-search (só o que a lista mostra)
export type ApiIgdbSearchResult = {
  igdb_id: number;
  title: string;
  year: number | null;
  cover_image_url: string | null;
  platforms: string[];
};

// Resposta de POST /api/v1/games/igdb-import: formulário preenchido, ainda não salvo
export type ApiIgdbDraft = Omit<ApiGame, "id" | "created_at" | "screenshots" | "steam_app_id" | "igdb_id"> & {
  screenshots: string[];
  steam_app_id: number | null;
  igdb_id: number;
  description_in_english: boolean; // o IGDB só tem sinopse em inglês
};

// Resposta de POST /api/v1/games/steam-import: formulário preenchido, ainda não salvo
export type ApiGameDraft = Omit<ApiGame, "id" | "created_at" | "screenshots" | "steam_app_id"> & {
  screenshots: string[];
  steam_app_id: number;
};

export type ApiReview = {
  id: string;
  user_id: string;
  game_id: string;
  rating: number; // 1–10 no backend
  body: string | null;
  username: string | null;
  display_name: string | null;
  avatar_url?: string | null; // foto do autor (APIs antigas não mandam)
  avatar_crop?: ImageCrop | null;
  is_expert: boolean;
  expertise_area: ExpertArea | null;
  title: string | null;
  pros: string | null;
  cons: string | null;
  pinned: boolean;
  is_spoiler?: boolean; // APIs antigas não mandam
  like_count?: number;
  liked_by_me?: boolean;
  game_title: string | null;
  game_cover_url: string | null;
  created_at: string;
  updated_at: string;
};

// GET /api/v1/games/{id}/friends: amigos que comentaram ou têm o jogo na lista
export type ApiGameFriendsSummary = {
  friends_total: number; // 0 = a pessoa ainda não tem amigos no app
  friend_count: number;
  friend_average: number | null; // escala 1–10
  playing_now: number;
  friends: {
    id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
    avatar_crop?: ImageCrop | null;
    status?: LibraryStatus | null; // APIs antigas não mandam
    rating?: number | null; // escala 1–10
  }[];
  completed_count?: number; // quantos zeraram (APIs antigas não mandam)
  completed_by?: { id: string; username: string; display_name: string | null; avatar_url: string | null }[]; // até 2
};

// Resposta de GET /api/v1/feed: comentários sorteados e, se pedidos, convites para avaliar
export type ApiFeedInviteGame = {
  id: string;
  title: string;
  cover_image_url: string | null;
  review_count: number;
};

// Nota do jogo na escala 1–10 da API (usuários e especialistas separados, como na página do jogo)
export type ApiFeedGameRating = {
  user_average: number | null;
  user_count: number;
  expert_average: number | null;
  expert_count: number;
};

export type ApiFeedItem =
  | { kind: "review"; review: ApiReview; game?: null; game_rating?: ApiFeedGameRating | null }
  | { kind: "invite"; game: ApiFeedInviteGame; review?: null; game_rating?: ApiFeedGameRating | null };

export type ApiFeedPage = { items: ApiFeedItem[]; has_more: boolean };

// TEXTO EDITÁVEL — motivos de denúncia de comentário (value = valor da API).
export type ReportReason = "ofensivo" | "spam" | "spoiler" | "outro";
export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "ofensivo", label: "Ofensivo" },
  { value: "spam", label: "Spam" },
  { value: "spoiler", label: "Spoiler" },
  { value: "outro", label: "Outro" },
];

export type ReportStatus = "pending" | "kept" | "removed";

// Item de GET /api/v1/moderation/reports (denúncias de um comentário com o mesmo status)
export type ApiReportGroup = {
  review_id: string;
  review_exists: boolean;
  current_body: string | null;
  review_body: string;
  review_rating: number;
  author_id: string | null;
  author_name: string;
  author_is_muted: boolean | null;
  author_is_active: boolean | null;
  author_deactivated_by_role: string | null;
  game_id: string | null;
  game_title: string;
  reasons: ReportReason[];
  reporters_count: number;
  last_reported_at: string;
  status: ReportStatus;
};

export type ExpertRequestStatus = "pending" | "approved" | "rejected";

export type ApiExpertRequest = {
  id: string;
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  expertise_area: ExpertArea;
  company: string | null;
  link: string | null;
  message: string;
  status: ExpertRequestStatus;
  rejection_reason: string | null;
  created_at: string;
  decided_at: string | null;
};

export type NotificationType =
  | "new_follower"
  | "friend_request"
  | "expert_request_approved"
  | "expert_request_rejected"
  | "review_removed"
  | "muted"
  | "unmuted";

export type ApiNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
};

export type ApiActivityItem = {
  kind: "expert_request" | "report";
  title: string;
  created_at: string;
  route: string;
};

// Resposta de GET /api/v1/admin/stats
export type ApiAdminStats = {
  users: number;
  experts: number;
  moderators: number;
  banned: number;
  muted: number;
  games: number;
  reviews: number;
  pending_expert_requests: number;
  pending_reports: number;
  recent_activity: ApiActivityItem[];
};

// Status de um jogo na "Minha lista" (mesmos valores do backend)
export type LibraryStatus = "completed" | "playing" | "plan_to_play" | "disliked";

export type ApiLibraryEntry = {
  game_id: string;
  status: LibraryStatus;
  created_at: string;
  updated_at: string;
};

export type ApiFriendUser = {
  id: string;
  username: string;
  avatar_url?: string | null;
  avatar_crop?: ImageCrop | null; // APIs antigas não mandam
};

export type ApiFriend = {
  friendship_id: string;
  user: ApiFriendUser;
  since: string;
};

export type ApiFriendRequest = {
  id: string;
  direction: "incoming" | "outgoing"; // incoming = recebido (pode aceitar)
  user: ApiFriendUser;
  created_at: string;
  mutual_count?: number | null; // amigos em comum; só no pedido recebido (APIs antigas não mandam)
};

export type ApiFriendRequestResult = {
  id: string;
  status: "pending" | "accepted"; // accepted: o outro já tinha pedido, virou amizade na hora
  user: ApiFriendUser;
};

// ── Seções sociais (Feed, Catálogo e Amigos) ───────────

export type ApiSocialGame = { id: string; title: string; cover_image_url: string | null };

// GET /api/v1/friends/playing
export type ApiFriendPlaying = {
  friend: ApiFriendUser;
  game: ApiSocialGame;
  game_rating: ApiFeedGameRating;
  since: string;
};

// GET /api/v1/games/trending
export type ApiTrendingGame = { game: ApiSocialGame; comment_count: number; game_rating: ApiFeedGameRating };

// GET /api/v1/friends/suggestions
export type ApiFriendSuggestion = {
  kind: "friend" | "expert"; // friend = amigo de amigo (Adicionar); expert = especialista (Seguir)
  user: ApiFriendUser;
  display_name: string | null;
  mutual_count: number;
  shared_games: number;
};

export type SocialPerson = { id: string; name: string; avatarUrl: string | null; avatarCrop: ImageCrop | null };
export type SocialGame = { id: string; title: string; cover: string | null };
export type FriendPlaying = { friend: SocialPerson; game: SocialGame; stars: number | null; since: string };
export type TrendingGame = { game: SocialGame; commentCount: number; stars: number | null };
export type FriendSuggestion = SocialPerson & {
  kind: "friend" | "expert";
  username: string;
  mutualCount: number;
  sharedGames: number;
};

// ── Conversões ─────────────────────────────────────────

export function mapApiGame(g: ApiGame): Game {
  return {
    id: g.id,
    title: g.title,
    genre: g.genre ?? "",
    category: g.category ?? "",
    styles: g.styles ?? [],
    platforms: g.platforms ?? [],
    developer: g.developer ?? "Desconhecido",
    year: g.release_date ? parseInt(g.release_date.split("-")[0], 10) : null,
    description: g.description ?? "",
    image: g.cover_image_url ? { uri: g.cover_image_url } : null,
    screenshots: g.screenshots ?? [],
    steamAppId: g.steam_app_id ?? null,
    releaseDate: g.release_date,
  };
}

export function mapApiReview(r: ApiReview): Review {
  return {
    id: r.id,
    userId: r.user_id,
    gameId: r.game_id,
    author: r.display_name || r.username || "Usuário",
    isExpert: r.is_expert,
    expertiseArea: r.expertise_area,
    // backend usa escala 1–10, o app exibe 1–5 estrelas
    rating: Math.max(1, Math.round(r.rating / 2)),
    body: r.body ?? "",
    date: r.created_at.split("T")[0],
    title: r.title,
    pros: r.pros,
    cons: r.cons,
    pinned: r.pinned,
    gameTitle: r.game_title,
    gameCover: r.game_cover_url,
    avatarUrl: r.avatar_url ?? null,
    avatarCrop: r.avatar_crop ?? null,
    isSpoiler: r.is_spoiler ?? false,
    likeCount: r.like_count ?? 0,
    likedByMe: r.liked_by_me ?? false,
  };
}

const mapSocialGame = (g: ApiSocialGame): SocialGame => ({ id: g.id, title: g.title, cover: g.cover_image_url });
const mapSocialPerson = (u: ApiFriendUser): SocialPerson => ({
  id: u.id,
  name: u.username,
  avatarUrl: u.avatar_url ?? null,
  avatarCrop: u.avatar_crop ?? null,
});
// Nota em estrelas: a dos usuários; sem ela, a dos especialistas (como na página do jogo)
const socialStars = (r: ApiFeedGameRating): number | null => {
  const average = r.user_average ?? r.expert_average;
  return average === null ? null : average / 2;
};

export function mapApiFriendPlaying(p: ApiFriendPlaying): FriendPlaying {
  return { friend: mapSocialPerson(p.friend), game: mapSocialGame(p.game), stars: socialStars(p.game_rating), since: p.since };
}

export function mapApiTrendingGame(t: ApiTrendingGame): TrendingGame {
  return { game: mapSocialGame(t.game), commentCount: t.comment_count, stars: socialStars(t.game_rating) };
}

export function mapApiFriendSuggestion(s: ApiFriendSuggestion): FriendSuggestion {
  return {
    ...mapSocialPerson(s.user),
    name: s.display_name || s.user.username,
    username: s.user.username,
    kind: s.kind,
    mutualCount: s.mutual_count,
    sharedGames: s.shared_games,
  };
}

// Tamanho mínimo do texto de um comentário (página do jogo e Feed)
export const MIN_COMMENT_LENGTH = 10;
// Limite do texto na API (ReviewCreate.body, max_length=5000)
export const MAX_COMMENT_LENGTH = 5000;

// estrelas (1–5) → escala do backend (1–10)
export function starsToApiRating(stars: number): number {
  return stars * 2;
}
