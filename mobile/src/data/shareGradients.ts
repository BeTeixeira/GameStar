// DEGRADÊS DO CARTÃO DE COMPARTILHAR — o app sorteia um a cada cartão; "Trocar cores" passa para o próximo.
// colors: de cima para baixo. accent: "Star" do logo e a bolinha da foto quando não há foto.
// Para criar um novo, copie um item e troque as cores (hex). TEXTO EDITÁVEL: name.
export type ShareGradient = { id: string; name: string; colors: [string, string, string]; accent: string };

export const SHARE_GRADIENTS: ShareGradient[] = [
  { id: "violeta", name: "Violeta", colors: ["#1E0F4D", "#2E1773", "#4F2E9E"], accent: "#B79CFF" },
  { id: "oceano", name: "Oceano", colors: ["#071A33", "#0F3460", "#1B6A8F"], accent: "#7FD4FF" },
  { id: "por-do-sol", name: "Pôr do sol", colors: ["#2B0B2E", "#7A1F45", "#C9533A"], accent: "#FFB38A" },
  { id: "floresta", name: "Floresta", colors: ["#06201A", "#0F4A3A", "#2A8060"], accent: "#86E8B0" },
  { id: "neon", name: "Neon", colors: ["#120024", "#4A0B5E", "#B0127A"], accent: "#FF7AD9" },
  { id: "brasa", name: "Brasa", colors: ["#121212", "#2E1E0E", "#6B3B10"], accent: "#FFC857" },
];

export const randomGradientIndex = () => Math.floor(Math.random() * SHARE_GRADIENTS.length);
