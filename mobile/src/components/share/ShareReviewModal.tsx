import React, { useEffect, useRef, useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, TurboModuleRegistry, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { useAppTheme } from "../../theme/ThemeContext";
import { SHARE_GRADIENTS, randomGradientIndex } from "../../data/shareGradients";
import AccentButton from "../AccentButton";
import FilterPills from "../FilterPills";
import ShareCard, { SHARE_SIZES, ShareAuthor, ShareCardData, ShareFormat, cardLayout } from "./ShareCard";

type Props = {
  data: ShareCardData | null;
  author: ShareAuthor;
  onClose: () => void;
};

// TEXTO EDITÁVEL — vai junto com a imagem (WhatsApp, Telegram...). O Instagram ignora o texto.
const SHARE_MESSAGE =
  "Quer ver mais avaliações desse jogo ou de outros? Vem pro GameStar conferir! 🎮⭐";

// react-native-share manda imagem + mensagem juntas. Ela é nativa: só existe no APK; no Expo Go
// cai no expo-sharing, que manda só a imagem.
// No navegador (versão web) o TurboModuleRegistry não existe
const hasNativeShare = TurboModuleRegistry?.get?.("RNShare") != null;

async function shareImage(uri: string) {
  const url = uri.startsWith("file://") ? uri : `file://${uri}`;
  if (hasNativeShare) {
    const Share = (await import("react-native-share")).default;
    // TEXTO EDITÁVEL: título da janela de compartilhar
    await Share.open({ url, type: "image/png", message: SHARE_MESSAGE, title: "Compartilhar avaliação" });
    return;
  }
  if (!(await Sharing.isAvailableAsync())) throw new Error("sharing unavailable");
  await Sharing.shareAsync(url, { mimeType: "image/png", dialogTitle: "Compartilhar avaliação" });
}

// Fechar a janela de compartilhar sem escolher app não é erro
function isUserCancel(e: unknown) {
  return e instanceof Error && /cancel|dismiss/i.test(e.message);
}

// TEXTOS EDITÁVEIS
const FORMATS: { value: ShareFormat; label: string }[] = [
  { value: "story", label: "Story" },
  { value: "feed", label: "Feed" },
];

// PRÉVIA DO CARTÃO — escolhe o formato e as cores, gera a imagem e abre o "Compartilhar" do aparelho.
export default function ShareReviewModal({ data, author, onClose }: Props) {
  const { colors } = useAppTheme();
  const window = useWindowDimensions();
  const cardRef = useRef<View>(null);
  const [format, setFormat] = useState<ShareFormat>("story");
  const [gradientIndex, setGradientIndex] = useState(randomGradientIndex);
  const [coverReady, setCoverReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cada cartão novo sorteia um degradê; sem capa (ou se ela demorar), libera o botão mesmo assim
  useEffect(() => {
    if (!data) return;
    setGradientIndex(randomGradientIndex());
    setError(null);
    setCoverReady(!data.cover);
    const timer = setTimeout(() => setCoverReady(true), 4000);
    return () => clearTimeout(timer);
  }, [data]);

  if (!data) return null;

  const { width, height } = cardLayout(format);
  const maxW = window.width - 48;
  const maxH = window.height * 0.62;
  const scale = Math.min(maxW / width, maxH / height);

  const share = async () => {
    setBusy(true);
    setError(null);
    try {
      // tamanho exato do molde (1080×1920 ou 1080×1350), seja qual for a densidade da tela
      const uri = await captureRef(cardRef, { format: "png", quality: 1, result: "tmpfile", ...SHARE_SIZES[format] });
      await shareImage(uri);
    } catch (e) {
      if (isUserCancel(e)) return;
      // TEXTO EDITÁVEL
      setError("Não foi possível gerar a imagem. Tente de novo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} hitSlop={8} accessibilityLabel="Fechar">
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          {/* TEXTO EDITÁVEL */}
          <Text style={[styles.title, { color: colors.textPrimary }]}>Compartilhar avaliação</Text>
          <View style={{ width: 24 }} />
        </View>

        <FilterPills<ShareFormat> options={FORMATS} selected={format} onSelect={setFormat} />

        {/* prévia: o cartão tem o tamanho real da imagem e aparece reduzido */}
        <View style={styles.previewArea}>
          <View style={{ width: width * scale, height: height * scale, borderRadius: 12, overflow: "hidden" }}>
            <View
              style={{
                position: "absolute",
                width,
                height,
                left: (width * scale - width) / 2,
                top: (height * scale - height) / 2,
                transform: [{ scale }],
              }}
            >
              <ShareCard
                ref={cardRef}
                data={data}
                author={author}
                format={format}
                gradient={SHARE_GRADIENTS[gradientIndex]}
                onCoverReady={() => setCoverReady(true)}
              />
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => setGradientIndex((i) => (i + 1) % SHARE_GRADIENTS.length)}
          style={[styles.shuffle, { borderColor: colors.cardBorder }]}
        >
          <Ionicons name="color-palette-outline" size={16} color={colors.accent} />
          {/* TEXTO EDITÁVEL */}
          <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: "600" }} maxFontSizeMultiplier={1.3}>
            Trocar cores · {SHARE_GRADIENTS[gradientIndex].name}
          </Text>
        </TouchableOpacity>

        {error && <Text style={{ color: colors.danger, fontSize: 12, textAlign: "center" }}>{error}</Text>}
        <AccentButton
          label={coverReady ? "Compartilhar" : "Carregando a capa…"}
          icon="share-social-outline"
          busy={busy}
          disabled={!coverReady}
          onPress={share}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 16, paddingTop: 40, gap: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 17, fontWeight: "700" },
  previewArea: { flex: 1, alignItems: "center", justifyContent: "center" },
  shuffle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 8,
    alignSelf: "center",
    paddingHorizontal: 16,
  },
});
