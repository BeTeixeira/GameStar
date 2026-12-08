/// <reference types="jest" />
// Busca do catálogo: acha o jogo mesmo com sigla, palavras fora de ordem, sem acento
// ou com um errinho de digitação. Os mais parecidos vêm primeiro.
import { searchGames } from "../src/utils/gameSearch";

type G = { title: string; developer: string; genre: string };
const game = (title: string, developer = "", genre = ""): G => ({ title, developer, genre });

const CATALOG: G[] = [
  game("Grand Theft Auto V", "Rockstar North", "Ação"),
  game("The Last of Us™ Part I", "Naughty Dog", "Ação, Aventura"),
  game("The Last of Us™ Parte II Remastered", "Naughty Dog", "Ação, Aventura"),
  game("Resident Evil 4", "CAPCOM", "Ação"),
  game("Resident Evil Village", "CAPCOM", "Ação"),
  game("Need for Speed™ Heat", "Ghost Games", "Corrida"),
  game("Mortal Kombat 11", "NetherRealm", "Luta"),
  game("Mortal Kombat X", "NetherRealm", "Luta"),
  game("Subnautica", "Unknown Worlds", "Aventura"),
  game("A Lenda do Herói - Edição Definitiva", "Dumativa", "Plataforma"),
  game("Batman™: Arkham Knight", "Rocksteady", "Ação"),
  game("Batman: Arkham City - Game of the Year Edition", "Rocksteady", "Ação"),
  game("Ori and the Will of the Wisps", "Moon Studios", "Plataforma"),
  game("Rayman Origins", "Ubisoft", "Plataforma"),
  game("Stardew Valley", "ConcernedApe", "RPG, Simulação"),
  game("Celeste", "Maddy Makes Games", "Plataforma"),
];

const titles = (query: string) => searchGames(CATALOG, query).map((g) => g.title);

describe("siglas", () => {
  it.each([
    ["gta", "Grand Theft Auto V"],
    ["GTA", "Grand Theft Auto V"],
    ["gta 5", "Grand Theft Auto V"],
    ["gtav", "Grand Theft Auto V"],
    ["nfs", "Need for Speed™ Heat"],
    ["mk 11", "Mortal Kombat 11"],
    ["re 4", "Resident Evil 4"],
  ])("%s acha %s em primeiro", (query, expected) => {
    expect(titles(query)[0]).toBe(expected);
  });

  it("tlou acha os dois The Last of Us", () => {
    expect(titles("tlou").slice(0, 2).sort()).toEqual([
      "The Last of Us™ Part I",
      "The Last of Us™ Parte II Remastered",
    ]);
  });

  it("tlou 2 prefere a Parte II", () => {
    expect(titles("tlou 2")[0]).toBe("The Last of Us™ Parte II Remastered");
  });
});

describe("palavras e acentos", () => {
  it("palavras fora de ordem ou incompletas", () => {
    expect(titles("auto grand")[0]).toBe("Grand Theft Auto V");
    expect(titles("last us")).toContain("The Last of Us™ Part I");
    expect(titles("arkham")).toHaveLength(2);
  });

  it("ignora acentos e símbolos de marca", () => {
    expect(titles("heroi")[0]).toBe("A Lenda do Herói - Edição Definitiva");
    expect(titles("lenda do herói")[0]).toBe("A Lenda do Herói - Edição Definitiva");
    expect(titles("batman knight")[0]).toBe("Batman™: Arkham Knight");
  });

  it("números romanos e arábicos são a mesma coisa", () => {
    expect(titles("mortal kombat 10")[0]).toBe("Mortal Kombat X");
    expect(titles("grand theft auto 5")[0]).toBe("Grand Theft Auto V");
  });
});

describe("erros de digitação", () => {
  it.each([
    ["resident evel", "Resident Evil"],
    ["subnautca", "Subnautica"],
    ["celest", "Celeste"],
    ["stardew valey", "Stardew Valley"],
  ])("%s acha %s", (query, expected) => {
    expect(titles(query)[0]).toContain(expected);
  });

  it("palavra curta não aceita erro (evita resultado aleatório)", () => {
    expect(titles("ari")).not.toContain("Ori and the Will of the Wisps");
  });
});

describe("ordem e limites", () => {
  it("nome exato vem antes de quem só começa igual", () => {
    expect(titles("ori")[0]).toBe("Ori and the Will of the Wisps");
    expect(titles("ori")).toContain("Rayman Origins");
  });

  it("também busca por desenvolvedora e gênero", () => {
    expect(titles("naughty dog")).toHaveLength(2);
    expect(titles("luta").sort()).toEqual(["Mortal Kombat 11", "Mortal Kombat X"]);
  });

  it("texto sem relação não acha nada", () => {
    expect(titles("xyzqwk")).toEqual([]);
  });

  it("busca vazia devolve tudo, na ordem original", () => {
    expect(searchGames(CATALOG, "   ")).toEqual(CATALOG);
  });
});

describe("categoria e estilos da planilha", () => {
  const withStyles = [
    { title: "Elden Ring", developer: "FromSoftware", genre: "Ação, RPG", category: "RPG", styles: ["Soulslike"] },
    { title: "Hades", developer: "Supergiant", genre: "Ação, Indie", category: "RPG", styles: ["Roguelike / Roguelite"] },
  ];

  test("acha pelo estilo", () => {
    expect(searchGames(withStyles, "soulslike").map((g) => g.title)).toEqual(["Elden Ring"]);
    expect(searchGames(withStyles, "roguelite").map((g) => g.title)).toEqual(["Hades"]);
  });
});
