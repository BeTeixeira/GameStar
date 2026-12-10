import React, { forwardRef } from "react";
import { Image, PixelRatio, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { mediaUrl } from "../../services/api";
import { ShareGradient } from "../../data/shareGradients";

export type ShareFormat = "story" | "feed";

export type ShareCardData = {
  gameTitle: string;
  cover: string | null; // endereço completo da capa
  rating: number; // 1 a 5 estrelas
  body: string;
};

export type ShareAuthor = { name: string; avatarUrl: string | null };

type Props = {
  data: ShareCardData;
  author: ShareAuthor;
  format: ShareFormat;
  gradient: ShareGradient;
  onCoverReady?: () => void;
};

// Tamanho final da imagem, em pixels (moldes de story e feed).
export const SHARE_SIZES: Record<ShareFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  feed: { width: 1080, height: 1350 },
};

// Tamanho do cartão na tela: a captura sai em pixels do aparelho, então 1080 px / densidade.
export function cardLayout(format: ShareFormat) {
  const ratio = PixelRatio.get();
  const width = SHARE_SIZES[format].width / ratio;
  const height = SHARE_SIZES[format].height / ratio;
  return { width, height, unit: width / 360 }; // unit: medidas desenhadas para 360 de largura
}

// Limite do trecho da análise; passou disso, corta na palavra e põe "[...]".
const BODY_LIMIT: Record<ShareFormat, number> = { story: 220, feed: 150 };

// Áreas seguras: o Instagram cobre o topo e a parte de baixo do story com botões e a legenda
// (≈13% e ≈19% da altura), e no feed pode recortar a imagem em quadrado. Tudo o que importa
// fica dentro dessas margens.
const STORY_SAFE = { top: 0.13, bottom: 0.19 };
const FEED_SAFE = (1350 - 1080) / 2 / 1350; // faixa de cima e de baixo fora do quadrado central
const STAR = "#FFC83D";

function excerpt(text: string, limit: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), limit - 20)).trim()} [...]`;
}

// CARTÃO DE COMPARTILHAR UMA AVALIAÇÃO — vira imagem (react-native-view-shot) e vai para o "Compartilhar".
// Usa o Image do React Native (e não o expo-image) porque a captura no Android não lê as imagens
// de hardware do expo-image. Textos sem aumento de fonte do aparelho, para a imagem sair igual em todos.
const ShareCard = forwardRef<View, Props>(function ShareCard({ data, author, format, gradient, onCoverReady }, ref) {
  const { width, height, unit: u } = cardLayout(format);
  const [c0, c1, c2] = gradient.colors;
  const story = format === "story";
  const note = data.rating.toFixed(1).replace(".", ",");
  const stars = Math.round(data.rating);
  const avatar = mediaUrl(author.avatarUrl);

  const starsRow = (size: number) => (
    <View style={{ flexDirection: "row", gap: 3 * u }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons key={i} name={i <= stars ? "star" : "star-outline"} size={size} color={STAR} />
      ))}
    </View>
  );

  const logo = (
    <View style={[styles.row, { gap: 8 * u }]}>
      <Image source={require("../../../assets/logo-gs.png")} style={{ width: 28 * u, height: 28 * u, borderRadius: 7 * u }} />
      <T style={{ color: "#FFFFFF", fontSize: 18 * u, fontWeight: "800" }}>
        Game<T style={{ color: gradient.accent }}>Star</T>
      </T>
    </View>
  );

  const rating = (big: number) => (
    <View style={[styles.row, { gap: 12 * u }]}>
      <T style={{ color: STAR, fontSize: big * u, fontWeight: "800", lineHeight: big * 1.1 * u }}>{note}</T>
      <View style={{ gap: 4 * u }}>
        {starsRow(15 * u)}
        {/* TEXTO EDITÁVEL */}
        <T style={{ color: "#FFFFFFCC", fontSize: 11 * u }}>de 5 estrelas</T>
      </View>
    </View>
  );

  const quote = (
    <View style={[styles.quote, { padding: 14 * u, borderRadius: 14 * u, gap: 10 * u }]}>
      {!!data.body && (
        <T style={{ color: "#FFFFFF", fontSize: (story ? 14 : 12.5) * u, lineHeight: (story ? 20 : 17.5) * u }}>
          “{excerpt(data.body, BODY_LIMIT[format])}”
        </T>
      )}
      <View style={[styles.row, { gap: 9 * u }]}>
        <View
          style={{
            width: 26 * u,
            height: 26 * u,
            borderRadius: 13 * u,
            backgroundColor: gradient.accent,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {avatar ? (
            <Image source={{ uri: avatar }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <T style={{ color: c0, fontSize: 12 * u, fontWeight: "800" }}>{author.name.slice(0, 1).toUpperCase()}</T>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <T style={{ color: "#FFFFFF", fontSize: 13 * u, fontWeight: "700" }} numberOfLines={1}>
            {author.name}
          </T>
          {/* TEXTO EDITÁVEL */}
          <T style={{ color: "#FFFFFFB3", fontSize: 10.5 * u }}>
            avaliou com {stars} {stars === 1 ? "estrela" : "estrelas"}
          </T>
        </View>
      </View>
    </View>
  );

  // TEXTO EDITÁVEL — convite para o app, dentro da própria imagem
  const footer = (
    <T style={{ color: "#FFFFFFD9", fontSize: 12 * u, textAlign: "center", lineHeight: 16 * u }}>
      Quer ver mais avaliações deste e de outros jogos?{"\n"}
      <T style={{ fontWeight: "800", color: gradient.accent }}>Vem pro GameStar!</T>
    </T>
  );

  const coverImage = data.cover ? (
    <Image source={{ uri: data.cover }} style={StyleSheet.absoluteFill} resizeMode="cover" onLoadEnd={onCoverReady} />
  ) : (
    <Ionicons name="game-controller-outline" size={50 * u} color="#FFFFFF55" />
  );

  return (
    <View ref={ref} collapsable={false} style={{ width, height, overflow: "hidden", backgroundColor: c0 }}>
      {story ? (
        <>
          <LinearGradient colors={[c0, c0, c1, c2]} locations={[0, 0.4, 0.7, 1]} style={StyleSheet.absoluteFill} />
          {/* capa no topo, que se apaga no degradê (fundo decorativo: pode ficar sob os botões) */}
          <View style={[styles.storyCover, { height: height * 0.5 }]}>
            {coverImage}
            <LinearGradient colors={[`${c0}00`, `${c0}33`, c0]} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
          </View>
          <View style={{ position: "absolute", top: height * STORY_SAFE.top, left: 24 * u }}>{logo}</View>
          {/* conteúdo preso de baixo para cima, acima da área da legenda do Instagram */}
          <View style={{ position: "absolute", left: 24 * u, right: 24 * u, bottom: height * STORY_SAFE.bottom, gap: 12 * u }}>
            <T style={{ color: "#FFFFFF", fontSize: 22 * u, fontWeight: "800", lineHeight: 27 * u }} numberOfLines={2}>
              {data.gameTitle}
            </T>
            {rating(46)}
            {quote}
            <View style={{ marginTop: 4 * u }}>{footer}</View>
          </View>
        </>
      ) : (
        <>
          <LinearGradient colors={[c0, c1, c2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          {/* tudo dentro do quadrado central, para o recorte quadrado do Instagram não cortar nada */}
          <View
            style={{
              flex: 1,
              paddingHorizontal: 24 * u,
              paddingVertical: height * FEED_SAFE + 6 * u,
              justifyContent: "space-between",
            }}
          >
            {logo}
            <View style={[styles.row, { gap: 14 * u, alignItems: "flex-start" }]}>
              <View style={[styles.feedCover, { width: 86 * u, height: 129 * u, borderRadius: 10 * u }]}>{coverImage}</View>
              <View style={{ flex: 1, gap: 8 * u, paddingTop: 2 * u }}>
                <T style={{ color: "#FFFFFF", fontSize: 18 * u, fontWeight: "800", lineHeight: 22 * u }} numberOfLines={3}>
                  {data.gameTitle}
                </T>
                {rating(38)}
              </View>
            </View>
            {quote}
            {footer}
          </View>
        </>
      )}
    </View>
  );
});

export default ShareCard;

// Texto do cartão: ignora o tamanho de fonte do aparelho. Cores fixas de propósito: o cartão
// tem o próprio degradê (src/data/shareGradients.ts), não o tema do app.
function T(props: React.ComponentProps<typeof Text>) {
  return <Text allowFontScaling={false} {...props} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  storyCover: { position: "absolute", top: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center" },
  quote: { backgroundColor: "#0000004D", borderWidth: 1, borderColor: "#FFFFFF26" },
  feedCover: { overflow: "hidden", backgroundColor: "#FFFFFF14", alignItems: "center", justifyContent: "center" },
});
