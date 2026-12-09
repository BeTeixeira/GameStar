import { ImageCrop } from "../types";

// ENQUADRAMENTO DA FOTO E DO FUNDO
// A imagem guardada na API fica inteira; o app só guarda onde ela fica dentro do quadro.
//   zoom 1   = a imagem cobre o quadro inteiro (como contentFit "cover")
//   zoom < 1 = mostra mais da imagem, sobrando espaço (o mínimo mostra a imagem toda)
//   x, y     = de -1 a 1; 0 = centro, -1 = encosta na borda esquerda/de cima, 1 = direita/de baixo
// Os mesmos limites estão na API (backend/app/domain/schemas/user.py, ImageCrop).

// Formato do fundo do perfil (perfil, perfil público e "Ajustar fundo"): 16:9, o mesmo de
// prints e vídeos, para fotos comuns de celular caberem quase inteiras
export const BANNER_RATIO = 16 / 9;

export const CROP_ZOOM_MAX = 5;
const CROP_ZOOM_FLOOR = 0.2;

export const DEFAULT_CROP: ImageCrop = { x: 0, y: 0, zoom: 1 };

export type Size = { width: number; height: number };
export type Placement = { left: number; top: number; width: number; height: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// Escala que faz a imagem cobrir o quadro (zoom 1)
function coverScale(frame: Size, image: Size): number {
  return Math.max(frame.width / image.width, frame.height / image.height);
}

// Menor zoom: a imagem inteira cabe no quadro
export function minZoom(frame: Size, image: Size): number {
  const contain = Math.min(frame.width / image.width, frame.height / image.height);
  return clamp(contain / coverScale(frame, image), CROP_ZOOM_FLOOR, 1);
}

// Onde desenhar a imagem dentro do quadro
export function placeImage(frame: Size, image: Size, crop: ImageCrop | null): Placement {
  const { x, y, zoom } = crop ?? DEFAULT_CROP;
  const scale = coverScale(frame, image) * clamp(zoom, minZoom(frame, image), CROP_ZOOM_MAX);
  const width = image.width * scale;
  const height = image.height * scale;
  // sobra de cada lado: com zoom alto é a parte cortada; com zoom baixo, o espaço vazio
  const spareX = (width - frame.width) / 2;
  const spareY = (height - frame.height) / 2;
  return {
    width,
    height,
    left: -spareX - clamp(x, -1, 1) * spareX,
    top: -spareY - clamp(y, -1, 1) * spareY,
  };
}

// Converte um deslocamento em pixels (arrasto) para o x/y do enquadramento
export function offsetToCrop(frame: Size, image: Size, zoom: number, dx: number, dy: number) {
  const scale = coverScale(frame, image) * zoom;
  const spareX = (image.width * scale - frame.width) / 2;
  const spareY = (image.height * scale - frame.height) / 2;
  return {
    x: spareX === 0 ? 0 : clamp(-dx / spareX, -1, 1),
    y: spareY === 0 ? 0 : clamp(-dy / spareY, -1, 1),
  };
}

// Arredonda para guardar (a API aceita qualquer número dentro dos limites)
export function roundCrop(crop: ImageCrop): ImageCrop {
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return { x: round(crop.x), y: round(crop.y), zoom: round(crop.zoom) };
}
