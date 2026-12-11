import { nextImageSize, placeImage, Size } from "../src/utils/crop";

// Fundo do perfil piscando no Android: o expo-image recarrega a imagem quando a view muda de
// tamanho e informa no onLoad o tamanho já reduzido. Só a proporção importa para enquadrar.
describe("nextImageSize", () => {
  it("usa o primeiro tamanho carregado", () => {
    expect(nextImageSize(null, { width: 1080, height: 720 })).toEqual({ width: 1080, height: 720 });
  });

  it("ignora recarga com a mesma proporção (arredondamento do Android)", () => {
    const current = { width: 1080, height: 720 };
    expect(nextImageSize(current, { width: 1079, height: 719 })).toBe(current);
    expect(nextImageSize(current, { width: 540, height: 360 })).toBe(current);
  });

  it("aceita imagem com proporção diferente", () => {
    const current = { width: 1080, height: 720 };
    expect(nextImageSize(current, { width: 720, height: 1080 })).toEqual({ width: 720, height: 1080 });
  });

  it("ignora tamanho zerado", () => {
    expect(nextImageSize(null, { width: 0, height: 0 })).toBeNull();
    const current = { width: 1080, height: 720 };
    expect(nextImageSize(current, { width: 0, height: 0 })).toBe(current);
  });
});

// Imita o ciclo do Android: a view muda de tamanho → o expo-image recarrega reduzindo para a view
// → onLoad com o tamanho arredondado → novo enquadramento. Devolve quantas vezes a view mudou.
function countResizes(frame: Size, photo: Size, density: number, guarded: boolean): number {
  let image: Size | null = null;
  let view: Size = { width: Math.round(frame.width * density), height: Math.round(frame.height * density) };
  let resizes = 0;
  for (let i = 0; i < 50; i++) {
    const scale = Math.min(1, Math.max(view.width / photo.width, view.height / photo.height));
    // o arredondamento varia a cada redução (para baixo, para cima)
    const round = i % 2 === 0 ? Math.floor : Math.ceil;
    const loaded = { width: round(photo.width * scale), height: round(photo.height * scale) };
    image = guarded ? nextImageSize(image, loaded) : loaded;
    const placed = placeImage(frame, image!, null);
    const next = { width: Math.round(placed.width * density), height: Math.round(placed.height * density) };
    if (next.width === view.width && next.height === view.height) continue;
    view = next;
    resizes++;
  }
  return resizes;
}

describe("ciclo de recarga no Android", () => {
  const banner = { width: 360, height: 240 };
  const avatars = [24, 28, 36, 92].map((size) => ({ width: size, height: size }));
  const photos = [
    { width: 4000, height: 3000 },
    { width: 3000, height: 4000 },
    { width: 4624, height: 2081 },
    { width: 1081, height: 1923 },
    { width: 6000, height: 1300 },
  ];

  it("sem a trava, a view muda de tamanho sem parar", () => {
    const worst = Math.max(...photos.map((photo) => countResizes(banner, photo, 2.75, false)));
    expect(worst).toBeGreaterThan(10);
  });

  it("com a trava, a view muda no máximo uma vez (fundo e fotos pequenas)", () => {
    for (const frame of [banner, ...avatars])
      for (const photo of photos)
        for (const density of [1, 1.5, 2, 2.75, 3.5])
          expect(countResizes(frame, photo, density, true)).toBeLessThanOrEqual(1);
  });
});
