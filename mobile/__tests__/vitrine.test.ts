import { layoutForWidth } from "../src/utils/useLayout";
import { heroCandidates, heroUrl } from "../src/utils/heroArt";
import {
  buildFriendsActivity,
  buildShelves,
  dayNumber,
  firstWithStatus,
  latestRelease,
  pickSpotlight,
  pickSpotlights,
} from "../src/utils/vitrine";
import { memberSince, showcaseGames } from "../src/utils/profileShowcase";
import { Game } from "../src/types";

const game = (over: Partial<Game> = {}): Game => ({
  id: "g1",
  title: "Hades",
  genre: "Ação, RPG",
  category: "RPG",
  styles: [],
  platforms: [],
  developer: "Supergiant Games",
  year: 2020,
  description: "",
  image: { uri: "https://example.com/capa.jpg" },
  screenshots: [],
  steamAppId: null,
  releaseDate: "2020-09-17",
  ...over,
});

describe("useLayout", () => {
  it("no celular nativo é sempre phone, em qualquer largura", () => {
    expect(layoutForWidth(1600, "android")).toBe("phone");
    expect(layoutForWidth(1600, "ios")).toBe("phone");
  });

  it("no navegador escolhe pelo tamanho da janela", () => {
    expect(layoutForWidth(390, "web")).toBe("phone");
    expect(layoutForWidth(767, "web")).toBe("phone");
    expect(layoutForWidth(768, "web")).toBe("tablet");
    expect(layoutForWidth(1199, "web")).toBe("tablet");
    expect(layoutForWidth(1200, "web")).toBe("desktop");
  });
});

describe("arte larga", () => {
  it("usa a arte da Steam, depois a primeira foto", () => {
    const g = game({ steamAppId: 1145360, screenshots: ["https://example.com/1.jpg"] });
    expect(heroCandidates(g)).toEqual([
      "https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/library_hero.jpg",
      "https://example.com/1.jpg",
    ]);
  });

  it("sem Steam e sem foto não tem arte (fica a capa desfocada)", () => {
    expect(heroUrl(game())).toBeNull();
    expect(heroUrl(game({ screenshots: ["https://example.com/1.jpg"] }))).toBe("https://example.com/1.jpg");
  });
});

describe("vitrine do catálogo", () => {
  const games = [
    game({ id: "a", title: "Antigo", releaseDate: "2010-01-01", steamAppId: 1 }),
    game({ id: "b", title: "Novo", releaseDate: "2025-05-01", steamAppId: 2 }),
    game({ id: "c", title: "Futuro", releaseDate: "2099-01-01" }),
    game({ id: "d", title: "Sem arte", releaseDate: "2024-01-01" }),
  ];
  const today = new Date("2026-12-21T12:00:00Z");

  it("o destaque tem arte larga e é o mesmo o dia todo", () => {
    const spot = pickSpotlight(games, today);
    expect(["a", "b"]).toContain(spot?.id);
    expect(pickSpotlight(games, new Date("2026-12-21T23:00:00Z"))?.id).toBe(spot?.id);
    expect(pickSpotlight([], today)).toBeNull();
  });

  it("prefere um jogo da lista do usuário", () => {
    expect(pickSpotlight(games, today, ["a"])?.id).toBe("a");
    // jogo da lista sem arte larga não conta
    expect(["a", "b"]).toContain(pickSpotlight(games, today, ["d"])?.id);
  });

  it("muda de um dia para o outro quando há mais de um jogo", () => {
    expect(dayNumber(new Date(2026, 11, 22)) - dayNumber(new Date(2026, 11, 21))).toBe(1);
  });

  it("lançamento é o mais recente que já saiu, sem repetir o destaque", () => {
    expect(latestRelease(games, [], today)?.id).toBe("b");
    expect(latestRelease(games, ["b"], today)?.id).toBe("d");
  });

  it("acha o jogo da lista pelo status", () => {
    expect(firstWithStatus(games, { d: "playing" }, "playing")?.id).toBe("d");
    expect(firstWithStatus(games, { d: "playing" }, "playing", ["d"])).toBeNull();
  });

  it("monta prateleiras por categoria, maiores primeiro, com limite de capas", () => {
    const many = [
      ...Array.from({ length: 12 }, (_, i) => game({ id: `r${i}`, category: "RPG" })),
      ...Array.from({ length: 4 }, (_, i) => game({ id: `p${i}`, category: "Plataforma" })),
      ...Array.from({ length: 2 }, (_, i) => game({ id: `t${i}`, category: "Tiro" })),
      ...Array.from({ length: 3 }, (_, i) => game({ id: `s${i}`, category: "", genre: "Estratégia, Simulação" })),
    ];
    const shelves = buildShelves(many, 9);
    expect(shelves.map((s) => s.title)).toEqual(["RPG", "Plataforma", "Estratégia"]);
    expect(shelves[0].games).toHaveLength(9);
    expect(shelves[2]).toMatchObject({ category: null, genre: "Estratégia" });
  });
});

describe("perfil no site", () => {
  const games = ["a", "b", "c", "d", "e"].map((id) => game({ id }));
  const getGame = (id: string) => games.find((g) => g.id === id);

  it("destaques primeiro, depois as notas maiores e a lista, sem repetir", () => {
    const ratings = new Map([
      ["c", 3],
      ["d", 5],
    ]);
    const list = showcaseGames(getGame, ["b"], ratings, { a: "playing", d: "completed", zz: "playing" }, 4);
    expect(list.map((g) => g.id)).toEqual(["b", "d", "c", "a"]);
  });

  it("mostra o mês e o ano da conta", () => {
    expect(memberSince("2026-12-02T10:00:00")).toBe("dez/2026");
    expect(memberSince(null)).toBeNull();
  });
});

describe("carrossel do destaque", () => {
  const today = new Date("2026-12-21T12:00:00Z");
  const games = ["a", "b", "c", "d"].map((id, i) =>
    game({ id, steamAppId: 100 + i, releaseDate: `2024-0${i + 1}-01` })
  );

  it("começa pelo destaque do dia e não repete jogos", () => {
    const list = pickSpotlights(games, today, [], 6);
    expect(list[0].id).toBe(pickSpotlight(games, today)?.id);
    expect(new Set(list.map((g) => g.id)).size).toBe(list.length);
    expect(list).toHaveLength(4);
  });

  it("primeiro os jogos da lista do usuário, depois os outros", () => {
    const list = pickSpotlights(games, today, ["b"], 3);
    expect(list[0].id).toBe("b");
    expect(list).toHaveLength(3);
  });
});

describe("atividade dos amigos", () => {
  const friend = { id: "f1", username: "rafa", avatarUrl: null, avatarCrop: null };
  const known = new Set(["g1", "g2", "g3"]);

  it("junta avaliações e lista, mais recentes primeiro, sem repetir jogo do mesmo amigo", () => {
    const list = buildFriendsActivity(
      [
        {
          friend,
          reviews: [{ game_id: "g1", rating: 8, created_at: "2026-12-10T10:00:00Z" }],
          library: [
            { game_id: "g1", status: "completed", updated_at: "2026-12-20T10:00:00Z" },
            { game_id: "g2", status: "playing", updated_at: "2026-12-15T10:00:00Z" },
            { game_id: "g3", status: "disliked", updated_at: "2026-12-19T10:00:00Z" },
            { game_id: "fora", status: "playing", updated_at: "2026-12-21T10:00:00Z" },
          ],
        },
      ],
      known
    );
    expect(list.map((a) => [a.gameId, a.kind])).toEqual([
      ["g2", "playing"],
      ["g1", "review"],
    ]);
    expect(list[1].rating).toBe(4);
  });

  it("sem amigos, lista vazia", () => {
    expect(buildFriendsActivity([], known)).toEqual([]);
  });
});
