// PERSONALIZAÇÃO DO PERFIL — bordas, estilos de nome e combos (pacote gamestar-perfil-app).
// tier: free = todo mundo tem; store = resgatado na loja (os de "conquista" também).
// Os ids precisam existir também na API (backend/app/domain/cosmetic_catalog.py).
// Nomes e descrições são TEXTO EDITÁVEL.

export type CosmeticTier = "free" | "store";

export type NameStyle = {
  id: string;
  name: string;
  note: string;
  tier: CosmeticTier;
  font: string; // chave da fonte em NAME_FONTS (carregada só quando aparece)
  fontSize: number; // tamanho no perfil; nas listas o nome usa escala menor
  color?: string;
  gradient?: { colors: string[]; direction: "horizontal" | "vertical" };
  glow?: { color: string; radius: number };
  shadow?: { x: number; y: number; color: string };
  stroke?: { width: number; color: string }; // o React Native não desenha contorno: ignorado
  letterSpacing?: number;
};

export type Border = { id: string; name: string; description: string; tier: CosmeticTier };

// Combo = borda + estilo de nome; resgatar o combo dá as duas peças
export type Combo = { id: string; name: string; borderId: string; nameStyleId: string };

export const DEFAULT_NAME_STYLE_ID = "padrao";

// combo-<id> = estilo próprio de um combo (o estilo base com outras cores)
export const NAME_STYLES: NameStyle[] = [
  {"id": "padrao", "name": "Padrão", "note": "Estilo do app", "tier": "free", "font": "SpaceGrotesk_700Bold", "fontSize": 40, "color": "#F4F0FF"},
  {"id": "limpo", "name": "Limpo", "note": "Neutro, bem legível", "tier": "free", "font": "Inter_600SemiBold", "fontSize": 38, "color": "#F4F0FF"},
  {"id": "arredondado", "name": "Arredondado", "note": "Amigável", "tier": "free", "font": "Fredoka_600SemiBold", "fontSize": 42, "color": "#FDE68A"},
  {"id": "manuscrito", "name": "Manuscrito", "note": "Letra de caderno", "tier": "free", "font": "Caveat_700Bold", "fontSize": 50, "color": "#F9A8D4"},
  {"id": "impacto", "name": "Impacto", "note": "Alto e condensado", "tier": "free", "font": "Anton_400Regular", "fontSize": 42, "color": "#F4F0FF", "letterSpacing": 1},
  {"id": "terminal", "name": "Terminal", "note": "Hacker verde", "tier": "free", "font": "ShareTechMono_400Regular", "fontSize": 36, "color": "#4ADE80", "glow": {"color": "rgba(74,222,128,0.6)", "radius": 6}},
  {"id": "arcade", "name": "Arcade", "note": "8-bit clássico", "tier": "store", "font": "PressStart2P_400Regular", "fontSize": 24, "color": "#FDE047", "shadow": {"x": 3, "y": 3, "color": "#DC2626"}},
  {"id": "pixel-fino", "name": "Pixel fino", "note": "Pixel limpo", "tier": "store", "font": "Silkscreen_700Bold", "fontSize": 32, "color": "#B79CFF", "shadow": {"x": 2, "y": 2, "color": "#3B2A8A"}},
  {"id": "tela-verde", "name": "Tela verde", "note": "Monitor antigo", "tier": "store", "font": "VT323_400Regular", "fontSize": 46, "color": "#86EFAC", "glow": {"color": "rgba(134,239,172,0.8)", "radius": 8}},
  {"id": "neon", "name": "Neon", "note": "Tubo de neon", "tier": "store", "font": "TiltNeon_400Regular", "fontSize": 42, "color": "#A5F3FC", "glow": {"color": "#22D3EE", "radius": 12}},
  {"id": "sci-fi", "name": "Sci-fi", "note": "Futurista", "tier": "store", "font": "Orbitron_800ExtraBold", "fontSize": 34, "gradient": {"colors": ["#22D3EE", "#8B5CF6"], "direction": "horizontal"}},
  {"id": "pontos", "name": "Pontos", "note": "Geométrico pontilhado", "tier": "store", "font": "ZenDots_400Regular", "fontSize": 32, "color": "#F472B6", "glow": {"color": "rgba(244,114,182,0.6)", "radius": 8}},
  {"id": "audiowide", "name": "Audiowide", "note": "Esportivo tech", "tier": "store", "font": "Audiowide_400Regular", "fontSize": 36, "gradient": {"colors": ["#E3DCFF", "#8B5CF6"], "direction": "vertical"}},
  {"id": "synthwave", "name": "Synthwave", "note": "Linhas retrô anos 80", "tier": "store", "font": "Monoton_400Regular", "fontSize": 34, "color": "#F472B6", "glow": {"color": "rgba(244,114,182,0.7)", "radius": 8}},
  {"id": "glitch", "name": "Glitch", "note": "Falha de sinal", "tier": "store", "font": "RubikGlitch_400Regular", "fontSize": 40, "color": "#22D3EE"},
  {"id": "velocidade", "name": "Velocidade", "note": "Corrida", "tier": "store", "font": "FasterOne_400Regular", "fontSize": 36, "gradient": {"colors": ["#FB923C", "#F43F5E"], "direction": "horizontal"}},
  {"id": "bloco", "name": "Bloco", "note": "Placa de rua", "tier": "store", "font": "Bungee_400Regular", "fontSize": 30, "color": "#F5C451", "shadow": {"x": 3, "y": 3, "color": "#7C2D12"}},
  {"id": "bloco-vazado", "name": "Bloco vazado", "note": "Com linha interna", "tier": "store", "font": "BungeeInline_400Regular", "fontSize": 34, "color": "#7DE3F4"},
  {"id": "militar", "name": "Militar", "note": "Estêncil tático", "tier": "store", "font": "BlackOpsOne_400Regular", "fontSize": 34, "color": "#A3E635", "letterSpacing": 1},
  {"id": "aco", "name": "Aço", "note": "Metal prateado", "tier": "store", "font": "RussoOne_400Regular", "fontSize": 36, "gradient": {"colors": ["#FFFFFF", "#9AA0B8", "#E6E8F2"], "direction": "vertical"}},
  {"id": "ouro-real", "name": "Ouro real", "note": "Romano dourado", "tier": "store", "font": "Cinzel_800ExtraBold", "fontSize": 36, "gradient": {"colors": ["#FFF3C4", "#F5C451", "#B7791F"], "direction": "vertical"}},
  {"id": "floresta", "name": "Floresta", "note": "Druida", "tier": "store", "font": "CinzelDecorative_700Bold", "fontSize": 32, "gradient": {"colors": ["#86EFAC", "#4ADE80", "#D2B48C"], "direction": "horizontal"}},
  {"id": "medieval", "name": "Medieval", "note": "Taverna", "tier": "store", "font": "MedievalSharp_400Regular", "fontSize": 38, "color": "#E7D3A8", "shadow": {"x": 2, "y": 2, "color": "#5A3A1E"}},
  {"id": "gotico", "name": "Gótico", "note": "Letra de jornal antigo", "tier": "store", "font": "UnifrakturCook_700Bold", "fontSize": 44, "color": "#F4F0FF", "glow": {"color": "rgba(244,63,94,0.7)", "radius": 10}},
  {"id": "pirata", "name": "Pirata", "note": "Corsário", "tier": "store", "font": "PirataOne_400Regular", "fontSize": 42, "color": "#FCA5A5", "shadow": {"x": 2, "y": 2, "color": "#7F1D1D"}},
  {"id": "metal", "name": "Metal", "note": "Banda de metal", "tier": "store", "font": "MetalMania_400Regular", "fontSize": 42, "gradient": {"colors": ["#FDE047", "#F43F5E", "#7F1D1D"], "direction": "vertical"}},
  {"id": "terror", "name": "Terror", "note": "Filme B", "tier": "store", "font": "Creepster_400Regular", "fontSize": 44, "color": "#86EFAC", "shadow": {"x": 2, "y": 2, "color": "#14532D"}},
  {"id": "sangue", "name": "Sangue", "note": "Pingando", "tier": "store", "font": "Nosifer_400Regular", "fontSize": 30, "color": "#DC2626", "glow": {"color": "rgba(220,38,38,0.6)", "radius": 6}},
  {"id": "elegante", "name": "Elegante", "note": "Serifa de revista", "tier": "store", "font": "PlayfairDisplay_900Black_Italic", "fontSize": 40, "gradient": {"colors": ["#FFF3C4", "#F5C451"], "direction": "vertical"}},
  {"id": "celestial", "name": "Celestial", "note": "Fino e luminoso", "tier": "store", "font": "CormorantGaramond_700Bold_Italic", "fontSize": 46, "color": "#FFF6D6", "glow": {"color": "rgba(255,233,168,0.8)", "radius": 8}},
  {"id": "cursiva", "name": "Cursiva", "note": "Pincelada", "tier": "store", "font": "Pacifico_400Regular", "fontSize": 36, "color": "#F9A8D4", "glow": {"color": "rgba(249,168,212,0.5)", "radius": 6}},
  {"id": "gordinha", "name": "Gordinha", "note": "Itálico retrô", "tier": "store", "font": "Shrikhand_400Regular", "fontSize": 38, "gradient": {"colors": ["#FDE68A", "#FB923C"], "direction": "vertical"}},
  {"id": "marcador", "name": "Marcador", "note": "Pichação", "tier": "store", "font": "PermanentMarker_400Regular", "fontSize": 36, "color": "#FDE047"},
  {"id": "quadrinhos", "name": "Quadrinhos", "note": "HQ", "tier": "store", "font": "Bangers_400Regular", "fontSize": 42, "color": "#FDE047", "shadow": {"x": 3, "y": 3, "color": "#DC2626"}, "stroke": {"width": 1.5, "color": "#1E1B4B"}, "letterSpacing": 1},
  {"id": "gelo-derretendo", "name": "Gelo derretendo", "note": "Pingos de tinta", "tier": "store", "font": "RubikWetPaint_400Regular", "fontSize": 36, "gradient": {"colors": ["#E0F2FE", "#38BDF8"], "direction": "vertical"}},
  {"id": "combo-inferno", "name": "Inferno", "note": "Exclusivo do combo", "tier": "store", "font": "Bungee_400Regular", "fontSize": 30, "color": "#F5C451", "shadow": {"x": 3, "y": 3, "color": "#7C2D12"}, "gradient": {"colors": ["#FDE047", "#FB923C", "#DC2626"], "direction": "vertical"}, "glow": {"color": "rgba(251,146,60,0.6)", "radius": 8}},
  {"id": "combo-cosmos", "name": "Cosmos", "note": "Exclusivo do combo", "tier": "store", "font": "Orbitron_800ExtraBold", "fontSize": 34, "gradient": {"colors": ["#B79CFF", "#22D3EE"], "direction": "horizontal"}},
  {"id": "combo-arco-iris", "name": "Arco-íris", "note": "Exclusivo do combo", "tier": "store", "font": "Fredoka_600SemiBold", "fontSize": 42, "color": "#FDE68A", "gradient": {"colors": ["#F43F5E", "#FB923C", "#F5C451", "#4ADE80", "#22D3EE", "#8B5CF6"], "direction": "horizontal"}},
];

export const BORDERS: Border[] = [
  {"id": "uv", "name": "Ultravioleta", "description": "Violeta com brilho", "tier": "free"},
  {"id": "tracejado", "name": "Tracejado", "description": "Anel pontilhado lilás", "tier": "free"},
  {"id": "squircle", "name": "Squircle", "description": "Quadrado arredondado", "tier": "free"},
  {"id": "bronze", "name": "Bronze", "description": "Bronze com pedrinhas", "tier": "store"},
  {"id": "prata", "name": "Prata", "description": "Prata com cristais", "tier": "store"},
  {"id": "ouro", "name": "Ouro", "description": "Ouro com gemas", "tier": "store"},
  {"id": "esmeralda", "name": "Esmeralda", "description": "Verde com brilho", "tier": "store"},
  {"id": "oceano", "name": "Oceano", "description": "Azul profundo", "tier": "store"},
  {"id": "synth", "name": "Synthwave", "description": "Rosa e violeta retrô", "tier": "store"},
  {"id": "neon", "name": "Neon", "description": "Contorno ciano pulsante", "tier": "store"},
  {"id": "brasa", "name": "Brasa", "description": "Laranja e vermelho", "tier": "store"},
  {"id": "gelo", "name": "Gelo", "description": "Cristais que brilham", "tier": "store"},
  {"id": "fogo", "name": "Fogo", "description": "Foguinhos em volta", "tier": "store"},
  {"id": "estrela", "name": "Estrelado", "description": "Estrelinhas piscando", "tier": "store"},
  {"id": "duplo", "name": "Duplo anel", "description": "Violeta e dourado", "tier": "store"},
  {"id": "arco", "name": "Arco-íris", "description": "Anel colorido girando", "tier": "store"},
  {"id": "holo", "name": "Holográfico", "description": "Degradê perolado girando", "tier": "store"},
  {"id": "hex", "name": "Hexágono", "description": "Facetada, como as badges", "tier": "store"},
  {"id": "octo", "name": "Octógono", "description": "Oito lados em ciano", "tier": "store"},
  {"id": "escudo", "name": "Escudo", "description": "Ouro e violeta", "tier": "store"},
  {"id": "losango", "name": "Losango", "description": "Diamante atrás do avatar", "tier": "store"},
  {"id": "pixel", "name": "Pixel", "description": "Quadrada, 8-bit", "tier": "store"},
  {"id": "eletrico", "name": "Elétrico", "description": "Raios que estalam", "tier": "store"},
  {"id": "saturno", "name": "Saturno", "description": "Anéis de planeta", "tier": "store"},
  {"id": "aureola", "name": "Auréola", "description": "Halo dourado flutuando", "tier": "store"},
  {"id": "druida", "name": "Druida", "description": "Chifres de cervo e folhas", "tier": "store"},
  {"id": "chifres", "name": "Chifres vermelhos", "description": "Dois chifres demoníacos", "tier": "store"},
  {"id": "asas", "name": "Asas", "description": "Penas douradas batendo", "tier": "store"},
  {"id": "coroa", "name": "Coroa", "description": "Ouro, gemas e brilhos", "tier": "store"},
];

export const COMBOS: Combo[] = [
  {"id": "inferno", "name": "Inferno", "borderId": "fogo", "nameStyleId": "combo-inferno"},
  {"id": "geada", "name": "Geada", "borderId": "gelo", "nameStyleId": "gelo-derretendo"},
  {"id": "tempestade", "name": "Tempestade", "borderId": "eletrico", "nameStyleId": "sci-fi"},
  {"id": "floresta", "name": "Floresta", "borderId": "druida", "nameStyleId": "floresta"},
  {"id": "demonio", "name": "Demônio", "borderId": "chifres", "nameStyleId": "metal"},
  {"id": "anjo", "name": "Anjo", "borderId": "aureola", "nameStyleId": "celestial"},
  {"id": "celestial", "name": "Celestial", "borderId": "asas", "nameStyleId": "ouro-real"},
  {"id": "realeza", "name": "Realeza", "borderId": "coroa", "nameStyleId": "elegante"},
  {"id": "cosmos", "name": "Cosmos", "borderId": "saturno", "nameStyleId": "combo-cosmos"},
  {"id": "arcade", "name": "Arcade", "borderId": "pixel", "nameStyleId": "arcade"},
  {"id": "retro-80", "name": "Retrô 80", "borderId": "synth", "nameStyleId": "synthwave"},
  {"id": "arco-iris", "name": "Arco-íris", "borderId": "arco", "nameStyleId": "combo-arco-iris"},
];

// Arquivo de cada fonte (o Metro exige require estático). Só as variações usadas.
export const NAME_FONTS: Record<string, number> = {
  Anton_400Regular: require("@expo-google-fonts/anton/400Regular/Anton_400Regular.ttf"),
  Audiowide_400Regular: require("@expo-google-fonts/audiowide/400Regular/Audiowide_400Regular.ttf"),
  Bangers_400Regular: require("@expo-google-fonts/bangers/400Regular/Bangers_400Regular.ttf"),
  BlackOpsOne_400Regular: require("@expo-google-fonts/black-ops-one/400Regular/BlackOpsOne_400Regular.ttf"),
  BungeeInline_400Regular: require("@expo-google-fonts/bungee-inline/400Regular/BungeeInline_400Regular.ttf"),
  Bungee_400Regular: require("@expo-google-fonts/bungee/400Regular/Bungee_400Regular.ttf"),
  Caveat_700Bold: require("@expo-google-fonts/caveat/700Bold/Caveat_700Bold.ttf"),
  CinzelDecorative_700Bold: require("@expo-google-fonts/cinzel-decorative/700Bold/CinzelDecorative_700Bold.ttf"),
  Cinzel_800ExtraBold: require("@expo-google-fonts/cinzel/800ExtraBold/Cinzel_800ExtraBold.ttf"),
  CormorantGaramond_700Bold_Italic: require("@expo-google-fonts/cormorant-garamond/700Bold_Italic/CormorantGaramond_700Bold_Italic.ttf"),
  Creepster_400Regular: require("@expo-google-fonts/creepster/400Regular/Creepster_400Regular.ttf"),
  FasterOne_400Regular: require("@expo-google-fonts/faster-one/400Regular/FasterOne_400Regular.ttf"),
  Fredoka_600SemiBold: require("@expo-google-fonts/fredoka/600SemiBold/Fredoka_600SemiBold.ttf"),
  Inter_600SemiBold: require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf"),
  MedievalSharp_400Regular: require("@expo-google-fonts/medievalsharp/400Regular/MedievalSharp_400Regular.ttf"),
  MetalMania_400Regular: require("@expo-google-fonts/metal-mania/400Regular/MetalMania_400Regular.ttf"),
  Monoton_400Regular: require("@expo-google-fonts/monoton/400Regular/Monoton_400Regular.ttf"),
  Nosifer_400Regular: require("@expo-google-fonts/nosifer/400Regular/Nosifer_400Regular.ttf"),
  Orbitron_800ExtraBold: require("@expo-google-fonts/orbitron/800ExtraBold/Orbitron_800ExtraBold.ttf"),
  Pacifico_400Regular: require("@expo-google-fonts/pacifico/400Regular/Pacifico_400Regular.ttf"),
  PermanentMarker_400Regular: require("@expo-google-fonts/permanent-marker/400Regular/PermanentMarker_400Regular.ttf"),
  PirataOne_400Regular: require("@expo-google-fonts/pirata-one/400Regular/PirataOne_400Regular.ttf"),
  PlayfairDisplay_900Black_Italic: require("@expo-google-fonts/playfair-display/900Black_Italic/PlayfairDisplay_900Black_Italic.ttf"),
  PressStart2P_400Regular: require("@expo-google-fonts/press-start-2p/400Regular/PressStart2P_400Regular.ttf"),
  RubikGlitch_400Regular: require("@expo-google-fonts/rubik-glitch/400Regular/RubikGlitch_400Regular.ttf"),
  RubikWetPaint_400Regular: require("@expo-google-fonts/rubik-wet-paint/400Regular/RubikWetPaint_400Regular.ttf"),
  RussoOne_400Regular: require("@expo-google-fonts/russo-one/400Regular/RussoOne_400Regular.ttf"),
  ShareTechMono_400Regular: require("@expo-google-fonts/share-tech-mono/400Regular/ShareTechMono_400Regular.ttf"),
  Shrikhand_400Regular: require("@expo-google-fonts/shrikhand/400Regular/Shrikhand_400Regular.ttf"),
  Silkscreen_700Bold: require("@expo-google-fonts/silkscreen/700Bold/Silkscreen_700Bold.ttf"),
  SpaceGrotesk_700Bold: require("@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf"),
  TiltNeon_400Regular: require("@expo-google-fonts/tilt-neon/400Regular/TiltNeon_400Regular.ttf"),
  UnifrakturCook_700Bold: require("@expo-google-fonts/unifrakturcook/700Bold/UnifrakturCook_700Bold.ttf"),
  VT323_400Regular: require("@expo-google-fonts/vt323/400Regular/VT323_400Regular.ttf"),
  ZenDots_400Regular: require("@expo-google-fonts/zen-dots/400Regular/ZenDots_400Regular.ttf"),
};
