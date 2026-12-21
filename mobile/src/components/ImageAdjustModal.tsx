import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useAppTheme } from "../theme/ThemeContext";
import { ImageCrop } from "../types";
import { useIsWide } from "../utils/useLayout";
import { BANNER_RATIO, CROP_ZOOM_MAX, DEFAULT_CROP, minZoom, nextImageSize, offsetToCrop, roundCrop, Size } from "../utils/crop";

type Props = {
  visible: boolean;
  kind: "avatar" | "banner"; // avatar = quadro redondo; banner = fundo 3:2
  uri: string | null; // imagem escolhida agora (arquivo local) ou a que já está no perfil
  initialCrop: ImageCrop | null;
  saving?: boolean;
  onCancel: () => void;
  onSave: (crop: ImageCrop) => void;
  onRemove?: () => void; // mostra "Remover" quando a imagem já está no perfil
};

// AJUSTAR FOTO — arrastar com um dedo e dar zoom com dois. Não corta o arquivo: devolve o
// enquadramento (src/utils/crop.ts), que o app aplica ao mostrar. Assim o GIF continua animado.
export default function ImageAdjustModal({ visible, kind, uri, initialCrop, saving, onCancel, onSave, onRemove }: Props) {
  const { colors } = useAppTheme();
  const { width: screenWidth } = useWindowDimensions();
  const wide = useIsWide();
  const frame: Size = useMemo(() => {
    if (kind === "avatar") {
      const side = Math.min(screenWidth - 64, 280);
      return { width: side, height: side };
    }
    // No site em tela larga o quadro não passa de 560 px (senão o fundo 3:2 sai da tela)
    const width = wide ? Math.min(screenWidth - 32, 560) : screenWidth - 32;
    return { width, height: width / BANNER_RATIO };
  }, [kind, screenWidth, wide]);

  const [image, setImage] = useState<Size | null>(null);
  useEffect(() => setImage(null), [uri]);

  // Estado do gesto (roda na thread de UI): zoom e deslocamento em px a partir do centro
  const zoom = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const start = useSharedValue({ zoom: 1, tx: 0, ty: 0 });

  const cover = image ? Math.max(frame.width / image.width, frame.height / image.height) : 1;
  const lowest = image ? minZoom(frame, image) : 1;
  const imgW = image?.width ?? frame.width;
  const imgH = image?.height ?? frame.height;

  // Aplica o enquadramento salvo quando a imagem carrega
  useEffect(() => {
    if (!image) return;
    const crop = initialCrop ?? DEFAULT_CROP;
    const z = Math.min(CROP_ZOOM_MAX, Math.max(lowest, crop.zoom));
    const scale = cover * z;
    zoom.value = z;
    tx.value = -crop.x * ((image.width * scale - frame.width) / 2);
    ty.value = -crop.y * ((image.height * scale - frame.height) / 2);
  }, [image, initialCrop, cover, lowest, frame, zoom, tx, ty]);

  const clampOffsets = () => {
    "worklet";
    const scale = cover * zoom.value;
    const spareX = Math.abs((imgW * scale - frame.width) / 2);
    const spareY = Math.abs((imgH * scale - frame.height) / 2);
    tx.value = Math.min(spareX, Math.max(-spareX, tx.value));
    ty.value = Math.min(spareY, Math.max(-spareY, ty.value));
  };

  const pan = Gesture.Pan()
    .onStart(() => {
      start.value = { zoom: zoom.value, tx: tx.value, ty: ty.value };
    })
    .onUpdate((e) => {
      tx.value = start.value.tx + e.translationX;
      ty.value = start.value.ty + e.translationY;
      clampOffsets();
    });

  const pinch = Gesture.Pinch()
    .onStart(() => {
      start.value = { zoom: zoom.value, tx: tx.value, ty: ty.value };
    })
    .onUpdate((e) => {
      zoom.value = Math.min(CROP_ZOOM_MAX, Math.max(lowest, start.value.zoom * e.scale));
      clampOffsets();
    });

  const imageStyle = useAnimatedStyle(() => {
    const scale = cover * zoom.value;
    const width = imgW * scale;
    const height = imgH * scale;
    return {
      position: "absolute",
      width,
      height,
      left: (frame.width - width) / 2 + tx.value,
      top: (frame.height - height) / 2 + ty.value,
    };
  });

  function save() {
    if (!image) return;
    const z = zoom.value;
    const { x, y } = offsetToCrop(frame, image, z, tx.value, ty.value);
    onSave(roundCrop({ x, y, zoom: z }));
  }

  function reset() {
    zoom.value = 1;
    tx.value = 0;
    ty.value = 0;
  }

  const frameShape = kind === "avatar" ? { borderRadius: frame.width / 2 } : { borderRadius: 10 };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel}>
      {/* O Modal do Android abre fora da raiz do app: os gestos precisam de outra raiz aqui */}
      <GestureHandlerRootView style={[styles.root, { backgroundColor: colors.background }]}>
        {/* TEXTO EDITÁVEL */}
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {kind === "avatar" ? "Ajustar foto" : "Ajustar fundo"}
        </Text>
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          Arraste para mover e use dois dedos para aproximar ou afastar.
        </Text>

        <GestureDetector gesture={Gesture.Simultaneous(pan, pinch)}>
          <View
            style={[
              styles.frame,
              frameShape,
              { width: frame.width, height: frame.height, borderColor: colors.accent, backgroundColor: colors.card },
            ]}
          >
            {uri && (
              <Animated.View style={imageStyle}>
                <Image
                  source={{ uri }}
                  style={StyleSheet.absoluteFill}
                  contentFit="fill"
                  autoplay
                  onLoad={(e) => {
                    const { width, height } = e.source;
                    // recarga do Android não muda o tamanho nem desfaz o ajuste da pessoa
                    setImage((current) => nextImageSize(current, { width, height }));
                  }}
                />
              </Animated.View>
            )}
            {!image && <ActivityIndicator color={colors.accent} />}
          </View>
        </GestureDetector>

        <TouchableOpacity onPress={reset} hitSlop={8} style={styles.reset} disabled={!image}>
          {/* TEXTO EDITÁVEL */}
          <Text style={{ color: colors.accent, fontSize: 12, fontWeight: "600" }}>Centralizar</Text>
        </TouchableOpacity>

        <View style={styles.buttons}>
          <TouchableOpacity
            onPress={onCancel}
            disabled={saving}
            style={[styles.button, { borderColor: colors.cardBorder, borderWidth: 1 }]}
          >
            <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: "600" }}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={save}
            disabled={saving || !image}
            style={[styles.button, { backgroundColor: colors.accent, opacity: image ? 1 : 0.6 }]}
          >
            {saving ? (
              <ActivityIndicator color={colors.onAccent} />
            ) : (
              <Text style={{ color: colors.onAccent, fontSize: 13, fontWeight: "700" }}>Salvar</Text>
            )}
          </TouchableOpacity>
        </View>

        {onRemove && (
          <TouchableOpacity onPress={onRemove} disabled={saving} hitSlop={8} style={styles.remove}>
            {/* TEXTO EDITÁVEL */}
            <Text style={{ color: colors.danger, fontSize: 12, fontWeight: "600" }}>
              {kind === "avatar" ? "Remover foto" : "Remover fundo"}
            </Text>
          </TouchableOpacity>
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  title: { fontSize: 18, fontWeight: "700", marginBottom: 6 },
  hint: { fontSize: 12, textAlign: "center", marginBottom: 20, lineHeight: 17 },
  frame: { overflow: "hidden", borderWidth: 2, alignItems: "center", justifyContent: "center" },
  reset: { marginTop: 14, paddingVertical: 4 },
  buttons: { flexDirection: "row", gap: 12, marginTop: 24, alignSelf: "stretch" },
  button: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 8, paddingVertical: 12 },
  remove: { marginTop: 18, paddingVertical: 4 },
});
