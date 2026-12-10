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
const BODY_LIMIT: Record<ShareFormat, number> = { story: 260, feed: 170 };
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
    <View style={[styles.row, { gap: 9 * u }]}>
      <Image source={require("../../../assets/logo-gs.png")} style={{ width: 34 * u, height: 34 * u, borderRadius: 9 * u }} />
      <T style={{ color: "#FFFFFF", fontSize: 21 * u, fontWeight: "800" }}>
        Game<T style={{ color: gradient.accent }}>Star</T>
      </T>
    </View>
  );

  const rating = (big: number) => (
    <View style={[styles.row, { gap: 12 * u }]}>
      <T style={{ color: STAR, fontSize: big * u, fontWeight: "800", lineHeight: big * 1.1 * u }}>{note}</T>
      <View style={{ gap: 4 * u }}>
        {starsRow(17 * u)}
        {/* TEXTO EDITÁVEL */}
        <T style={{ color: "#FFFFFFCC", fontSize: 12 * u }}>de 5 estrelas</T>
      </View>
    </View>
  );

  const quote = (
    <View style={[styles.quote, { padding: 16 * u, borderRadius: 14 * u, gap: 12 * u }]}>
      {!!data.body && (
        <T style={{ color: "#FFFFFF", fontSize: (story ? 15 : 13.5) * u, lineHeight: (story ? 22 : 19) * u }}>
          “{excerpt(data.body, BODY_LIMIT[format])}”
        </T>
      )}
      <View style={[styles.row, { gap: 10 * u }]}>
        <View
          style={{
            width: 30 * u,
            height: 30 * u,
            borderRadius: 15 * u,
            backgroundColor: gradient.accent,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {avatar ? (
            <Image source={{ uri: avatar }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <T style={{ color: c0, fontSize: 14 * u, fontWeight: "800" }}>{author.name.slice(0, 1).toUpperCase()}</T>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <T style={{ color: "#FFFFFF", fontSize: 14 * u, fontWeight: "700" }} numberOfLines={1}>
            {author.name}
          </T>
          {/* TEXTO EDITÁVEL */}
          <T style={{ color: "#FFFFFFB3", fontSize: 11.5 * u }}>
            avaliou com {stars} {stars === 1 ? "estrela" : "estrelas"}
          </T>
        </View>
      </View>
    </View>
  );

  // TEXTO EDITÁVEL
  const footer = (
    <T style={{ color: "#FFFFFFD9", fontSize: 13 * u, textAlign: "center" }}>Descubra e avalie jogos no GameStar</T>
  );

  const coverImage = data.cover ? (
    <Image
      source={{ uri: data.cover }}
      style={StyleSheet.absoluteFill}
      resizeMode="cover"
      onLoadEnd={onCoverReady}
    />
  ) : (
    <Ionicons name="game-controller-outline" size={60 * u} color="#FFFFFF55" />
  );

  return (
    <View ref={ref} collapsable={false} style={{ width, height, overflow: "hidden", backgroundColor: c0 }}>
      {story ? (
        <>
          <LinearGradient colors={[c0, c0, c1, c2]} locations={[0, 0.45, 0.75, 1]} style={StyleSheet.absoluteFill} />
          {/* capa grande no topo, que se apaga no degradê */}
          <View style={[styles.storyCover, { height: height * 0.5 }]}>
            {coverImage}
            <LinearGradient colors={[`${c0}00`, `${c0}00`, c0]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
            <LinearGradient colors={[`${c0}99`, `${c0}00`]} style={[styles.topShade, { height: 90 * u }]} />
          </View>
          <View style={{ position: "absolute", top: 26 * u, left: 24 * u }}>{logo}</View>
          <View style={{ position: "absolute", left: 24 * u, right: 24 * u, top: height * 0.47, gap: 14 * u }}>
            <T style={{ color: "#FFFFFF", fontSize: 25 * u, fontWeight: "800", lineHeight: 30 * u }} numberOfLines={2}>
              {data.gameTitle}
            </T>
            {rating(54)}
            {quote}
            <View style={{ marginTop: 6 * u }}>{footer}</View>
          </View>
        </>
      ) : (
        <>
          <LinearGradient colors={[c0, c1, c2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={{ flex: 1, padding: 22 * u, gap: 16 * u }}>
            {logo}
            <View style={[styles.row, { gap: 16 * u, alignItems: "flex-start" }]}>
              <View style={[styles.feedCover, { width: 112 * u, height: 168 * u, borderRadius: 12 * u }]}>{coverImage}</View>
              <View style={{ flex: 1, gap: 10 * u, paddingTop: 4 * u }}>
                <T style={{ color: "#FFFFFF", fontSize: 21 * u, fontWeight: "800", lineHeight: 26 * u }} numberOfLines={3}>
                  {data.gameTitle}
                </T>
                {rating(44)}
              </View>
            </View>
            {quote}
            <View style={{ flex: 1, justifyContent: "flex-end" }}>{footer}</View>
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
  topShade: { position: "absolute", top: 0, left: 0, right: 0 },
  quote: { backgroundColor: "#0000004D", borderWidth: 1, borderColor: "#FFFFFF26" },
  feedCover: { overflow: "hidden", backgroundColor: "#FFFFFF14", alignItems: "center", justifyContent: "center" },
});
