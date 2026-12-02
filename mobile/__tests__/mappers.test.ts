/// <reference types="jest" />
// Conversões da resposta da API para os tipos do app (src/types/index.ts) e o texto de
// erro das ações em comentários (src/utils/errors.ts).
import { ApiGame, ApiMe, ApiReview, mapApiGame, mapApiMe, mapApiReview } from "../src/types";
import { FORBIDDEN_MESSAGE, actionErrorMessage } from "../src/utils/errors";

const apiGame = (over: Partial<ApiGame> = {}): ApiGame => ({
  id: "g1",
  title: "Celeste",
  genre: "Plataforma",
  developer: "Maddy Makes Games",
  release_date: "2018-01-25",
  description: "Ajude Madeline a escalar a montanha.",
  cover_image_url: "https://example.com/capa.jpg",
  screenshots: ["https://example.com/1.jpg"],
  created_at: "2026-12-02T10:00:00",
  ...over,
});

const apiReview = (over: Partial<ApiReview> = {}): ApiReview => ({
  id: "r1",
  user_id: "u1",
  game_id: "g1",
  rating: 8,
  body: "Muito bom",
  username: "ana",
  display_name: "Ana",
  is_expert: false,
  expertise_area: null,
  title: null,
  pros: null,
  cons: null,
  pinned: false,
  game_title: "Celeste",
  game_cover_url: null,
  created_at: "2026-12-01T18:30:00",
  updated_at: "2026-12-01T18:30:00",
  ...over,
});

describe("mapApiGame", () => {
  it("converte data em ano e capa em imagem", () => {
    const game = mapApiGame(apiGame());
    expect(game.year).toBe(2018);
    expect(game.image).toEqual({ uri: "https://example.com/capa.jpg" });
    expect(game.screenshots).toEqual(["https://example.com/1.jpg"]);
  });

  it("campos vazios viram valores seguros para a tela", () => {
    const game = mapApiGame(
      apiGame({ genre: null, developer: null, release_date: null, description: null, cover_image_url: null, screenshots: undefined })
    );
    expect(game).toMatchObject({ genre: "", developer: "Desconhecido", year: null, description: "", image: null, screenshots: [] });
  });
});

describe("mapApiReview", () => {
  it.each([
    [10, 5],
    [8, 4],
    [7, 4],
    [2, 1],
    [1, 1],
  ])("nota %i da API (1–10) vira %i estrelas", (apiRating, stars) => {
    expect(mapApiReview(apiReview({ rating: apiRating })).rating).toBe(stars);
  });

  it("autor: nome de exibição, senão usuário, senão 'Usuário'", () => {
    expect(mapApiReview(apiReview()).author).toBe("Ana");
    expect(mapApiReview(apiReview({ display_name: null })).author).toBe("ana");
    expect(mapApiReview(apiReview({ display_name: null, username: null })).author).toBe("Usuário");
  });

  it("data sem hora e campos novos com padrão para APIs antigas", () => {
    const review = mapApiReview(apiReview());
    expect(review.date).toBe("2026-12-01");
    expect(review).toMatchObject({ isSpoiler: false, likeCount: 0, likedByMe: false, avatarUrl: null });
  });
});

describe("mapApiMe", () => {
  const me = (over: Partial<ApiMe> = {}): ApiMe =>
    ({
      id: "u1",
      username: "ana",
      email: "ana@gmail.com",
      role: "user",
      display_name: null,
      bio: null,
      avatar_url: null,
      banner_url: null,
      notify_friend_requests: true,
      notify_comments: true,
      notify_recommendations: false,
      private_profile: true,
      account_type: "normal",
      company: null,
      expertise_area: null,
      followers_count: 3,
      ...over,
    }) as ApiMe;

  it("converte nomes da API para o app", () => {
    expect(mapApiMe(me())).toMatchObject({ username: "ana", privateProfile: true, followersCount: 3, accountType: "normal" });
  });

  it("campos que APIs antigas não mandam ganham padrão", () => {
    const user = mapApiMe(me({ hide_game_comments: undefined, is_muted: undefined }));
    expect(user.hideGameComments).toBe(false);
    expect(user.isMuted).toBe(false);
  });
});

describe("actionErrorMessage", () => {
  it("403: mensagem própria em português e recarrega a conta (pode ter sido silenciado)", () => {
    const refreshMe = jest.fn(() => Promise.resolve());
    expect(actionErrorMessage({ status: 403, message: "Your account is muted." }, "falhou", refreshMe)).toBe(FORBIDDEN_MESSAGE);
    expect(refreshMe).toHaveBeenCalledTimes(1);
  });

  it("outros erros mostram a mensagem recebida, ou o texto padrão", () => {
    const refreshMe = jest.fn(() => Promise.resolve());
    expect(actionErrorMessage({ status: 500, message: "Erro HTTP 500" }, "falhou", refreshMe)).toBe("Erro HTTP 500");
    expect(actionErrorMessage({}, "Não foi possível curtir.", refreshMe)).toBe("Não foi possível curtir.");
    expect(refreshMe).not.toHaveBeenCalled();
  });
});
