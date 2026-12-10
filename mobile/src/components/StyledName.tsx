import React, { useEffect, useState } from "react";
import { StyleProp, Text, TextStyle } from "react-native";
import * as Font from "expo-font";
import MaskedView from "@react-native-masked-view/masked-view";
import { LinearGradient } from "expo-linear-gradient";
import { DEFAULT_NAME_STYLE_ID, NAME_FONTS, NAME_STYLES, NameStyle } from "../data/personalizacao";
import { useAppTheme } from "../theme/ThemeContext";
import { contrast, isHex } from "../theme/themes";

type Props = {
  text: string;
  styleId?: string | null; // null = estilo padrão
  scale?: number; // 1 = tamanho do design (grande); o perfil usa ~0.6
  style?: StyleProp<TextStyle>; // alinhamento, margens
};

export function nameStyleById(id: string | null | undefined): NameStyle {
  return NAME_STYLES.find((s) => s.id === id) ?? NAME_STYLES.find((s) => s.id === DEFAULT_NAME_STYLE_ID)!;
}

// Carrega a fonte só quando ela aparece na tela (são 35 fontes; carregar todas pesaria o app)
function useNameFont(key: string): boolean {
  const [loaded, setLoaded] = useState(() => Font.isLoaded(key));
  useEffect(() => {
    if (Font.isLoaded(key)) {
      setLoaded(true);
      return;
    }
    setLoaded(false);
    let alive = true;
    const file = NAME_FONTS[key];
    if (!file) return;
    Font.loadAsync({ [key]: file })
      .then(() => alive && setLoaded(true))
      .catch(() => {}); // sem a fonte, fica a do sistema
    return () => {
      alive = false;
    };
  }, [key]);
  return loaded;
}

// NOME COM ESTILO (loja → Nomes): fonte, cor, degradê, brilho e sombra.
// Contorno de letra não existe no React Native: os estilos com contorno usam só a sombra.
export default function StyledName({ text, styleId, scale = 1, style }: Props) {
  const { colors, theme } = useAppTheme();
  const s = nameStyleById(styleId);
  const fontLoaded = useNameFont(s.font);

  // Cores pensadas para fundo escuro: no tema claro, nome claro demais usa a cor do texto
  const base = s.id === DEFAULT_NAME_STYLE_ID ? colors.textPrimary : s.color ?? colors.textPrimary;
  const color = theme.light && isHex(base) && contrast(base, colors.background) < 2 ? colors.textPrimary : base;

  const textStyle: TextStyle = {
    fontFamily: fontLoaded ? s.font : undefined,
    fontWeight: fontLoaded ? undefined : "800",
    fontSize: s.fontSize * scale,
    letterSpacing: s.letterSpacing,
    color: s.gradient ? "#000000" : color,
    ...(s.glow && {
      textShadowColor: s.glow.color,
      textShadowRadius: s.glow.radius,
      textShadowOffset: { width: 0, height: 0 },
    }),
    // sombra dura tem prioridade sobre o brilho
    ...(s.shadow && {
      textShadowColor: s.shadow.color,
      textShadowRadius: 1,
      textShadowOffset: { width: s.shadow.x * scale, height: s.shadow.y * scale },
    }),
  };

  const content = (extra?: StyleProp<TextStyle>) => (
    <Text style={[textStyle, extra]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.2}>
      {text}
    </Text>
  );

  if (!s.gradient) return content(style);

  const horizontal = s.gradient.direction === "horizontal";
  return (
    <MaskedView style={[{ flexDirection: "row" }, style]} maskElement={content()}>
      <LinearGradient
        colors={s.gradient.colors as [string, string, ...string[]]}
        start={{ x: 0, y: 0 }}
        end={horizontal ? { x: 1, y: 0 } : { x: 0, y: 1 }}
      >
        {content({ opacity: 0 })}
      </LinearGradient>
    </MaskedView>
  );
}
