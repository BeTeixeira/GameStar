/// <reference types="jest" />
// Seções sociais do app (src/utils/social.ts) e os mapeadores delas (src/types/index.ts).
import { ApiFriendPlaying, ApiFriendSuggestion, ApiGameFriendsSummary, ApiTrendingGame, mapApiFriendPlaying, mapApiFriendSuggestion, mapApiTrendingGame } from "../src/types";
import { friendsLine, mutualLabel, searchPeople, sinceLabel, suggestionReason, withPlayingInvite } from "../src/utils/social";

const rating = (over = {}) => ({ user_average: 9, user_count: 2, expert_average: null, expert_count: 0, ...over });
const game = { id: "g1", title: "Hades", cover_image_url: "https://example.com/h.jpg" };
const user = { id: "u1", username: "rafa" };

describe("mapeadores", () => {
  test("amigo jogando: nota em estrelas e foto opcional", () => {
    const api: ApiFriendPlaying = { friend: user, game, game_rating: rating(), since: "2026-12-20T10:00:00" };
    expect(mapApiFriendPlaying(api)).toEqual({
      friend: { id: "u1", name: "rafa", avatarUrl: null, avatarCrop: null },
      game: { id: "g1", title: "Hades", cover: "https://example.com/h.jpg" },
      stars: 4.5,
      since: "2026-12-20T10:00:00",
    });
  });
  test("em alta: sem nota de usuários usa a dos especialistas; sem nenhuma, null", () => {
    const api = (r: object): ApiTrendingGame => ({ game, comment_count: 7, game_rating: rating(r) });
    expect(mapApiTrendingGame(api({ user_average: null, user_count: 0, expert_average: 8, expert_count: 1 })).stars).toBe(4);
    expect(mapApiTrendingGame(api({ user_average: null, user_count: 0 })).stars).toBeNull();
  });
  test("sugestão usa o nome de exibição quando existe", () => {
    const api: ApiFriendSuggestion = { kind: "expert", user, display_name: "Rafa Lima", mutual_count: 0, shared_games: 3 };
    expect(mapApiFriendSuggestion(api)).toMatchObject({ kind: "expert", name: "Rafa Lima", username: "rafa", sharedGames: 3 });
  });
});

describe("textos", () => {
  const now = new Date("2026-12-22T12:00:00Z");
  test.each([
    ["2026-12-22T11:59:40", "agora"],
    ["2026-12-22T11:20:00", "há 40 min"],
    ["2026-12-22T09:00:00", "há 3 h"],
    ["2026-12-21T09:00:00", "há 1 dia"],
    ["2026-12-17T12:00:00Z", "há 5 dias"],
    ["2026-12-08T12:00:00", "há 2 semanas"],
    ["2026-09-20T12:00:00", "há 3 meses"],
  ])("desde %s = %s", (iso, label) => expect(sinceLabel(iso, now)).toBe(label));

  test("amigos em comum", () => {
    expect(mutualLabel(1)).toBe("1 amigo em comum");
    expect(mutualLabel(2)).toBe("2 amigos em comum");
    expect(mutualLabel(0)).toBeNull();
    expect(mutualLabel(undefined)).toBeNull(); // API antiga
  });
  test("motivo da sugestão", () => {
    expect(suggestionReason({ kind: "friend", mutualCount: 2, sharedGames: 0 })).toBe("2 amigos em comum");
    expect(suggestionReason({ kind: "expert", mutualCount: 0, sharedGames: 1 })).toBe("Especialista · analisou 1 jogo da sua lista");
  });

  const person = (username: string) => ({ id: username, username, display_name: null, avatar_url: null });
  const summary = (over: Partial<ApiGameFriendsSummary> = {}): ApiGameFriendsSummary => ({
    friends_total: 9, friend_count: 4, friend_average: 9.2, playing_now: 0, friends: [], ...over,
  });
  test("linha do cartão de amigos na página do jogo", () => {
    expect(friendsLine(summary({ completed_count: 2, completed_by: [person("Rafa"), person("Cauê")] })))
      .toBe("4 amigos jogaram · média 4,6 · Rafa e Cauê zeraram");
    expect(friendsLine(summary({ completed_count: 1, completed_by: [person("Rafa")], friend_count: 1, friend_average: null })))
      .toBe("1 amigo jogou · Rafa zerou");
    expect(friendsLine(summary({ completed_count: 4, completed_by: [person("Rafa"), person("Cauê")] })))
      .toBe("4 amigos jogaram · média 4,6 · Rafa, Cauê e mais 2 zeraram");
    expect(friendsLine(summary({ playing_now: 2 }))).toBe("4 amigos jogaram · média 4,6 · 2 jogando agora"); // API antiga
  });
});

describe("convite do jogo que a pessoa está jogando", () => {
  test("entra depois do 3º cartão, ou no fim se houver menos", () => {
    expect(withPlayingInvite([1, 2, 3, 4], 0)).toEqual([1, 2, 3, 0, 4]);
    expect(withPlayingInvite([1], 0)).toEqual([1, 0]);
    expect(withPlayingInvite([], 0)).toEqual([]);
  });
});

test("busca de amigos ignora acento, maiúscula e @", () => {
  const people = ["Cauê", "rafa", "Marina"];
  const find = (q: string) => searchPeople(people, q, (p) => p);
  expect(find("caue")).toEqual(["Cauê"]);
  expect(find("@RAF")).toEqual(["rafa"]);
  expect(find(" ")).toEqual(people);
  expect(find("zz")).toEqual([]);
});
