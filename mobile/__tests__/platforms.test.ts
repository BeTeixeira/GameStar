import { matchesPlatforms, PLATFORM_GROUPS, platformName } from "../src/data/plataformas";

describe("filtro de plataformas", () => {
  const hades = ["steam", "epic", "switch"];

  it("a primeira etapa (grupo) acha qualquer plataforma do grupo", () => {
    expect(matchesPlatforms(hades, "pc", [])).toBe(true);
    expect(matchesPlatforms(hades, "console", [])).toBe(true);
    expect(matchesPlatforms(hades, "mobile", [])).toBe(false);
  });

  it("a segunda etapa acha o jogo se ele estiver em qualquer uma das marcadas", () => {
    expect(matchesPlatforms(hades, "console", ["switch", "xbox"])).toBe(true);
    expect(matchesPlatforms(hades, "console", ["xbox", "playstation"])).toBe(false);
    expect(matchesPlatforms(hades, "pc", ["gog"])).toBe(false);
  });

  it("jogo sem plataforma não aparece no filtro", () => {
    expect(matchesPlatforms([], "pc", [])).toBe(false);
    expect(matchesPlatforms(undefined, "pc", [])).toBe(false);
  });

  it("sem grupo escolhido, não filtra", () => {
    expect(matchesPlatforms([], "", [])).toBe(true);
  });

  it("é a mesma lista do servidor (backend/app/domain/game_platforms.py)", () => {
    expect(PLATFORM_GROUPS.map((g) => g.code)).toEqual(["pc", "console", "mobile"]);
    const codes = PLATFORM_GROUPS.flatMap((g) => g.platforms.map((p) => p.code));
    expect(codes).toEqual([
      "steam", "epic", "gog", "pc-outras",
      "playstation", "xbox", "switch", "ds", "wii", "nintendo-classico",
      "android", "ios",
    ]);
    expect(platformName("ds")).toBe("Nintendo DS / 3DS");
  });
});
