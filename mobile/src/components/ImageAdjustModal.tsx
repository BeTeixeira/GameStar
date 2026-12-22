import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Modal, Platform, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useAppTheme } from "../theme/ThemeContext";
import { ImageCrop } from "../types";
import { useIsWide } from "../utils/useLayout";
import { BANNER_RATIO, WEB_BANNER_RATIO, CROP_ZOOM_MAX, DEFAULT_CROP, minZoom, nextImageSize, offsetToCrop, roundCrop, Size } from "../utils/crop";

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
    // No site em tela larga o quadro tem o formato largo do fundo do perfil no site (4:1),
    // para a pessoa ver exatamente o corte que vai aparecer
    if (wide) {
      const width = Math.min(screenWidth - 48, 960);
      return { width, height: width / WEB_BANNER_RATIO };
    }
    const width = screenWidth - 32;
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
  // No site a imagem sempre preenche o quadro (sem sobrar espaço vazio): o ajuste escolhe
  // onde cortar (arrastando) e quanto aproximar
  const web = Platform.OS === "web";
  const lowest = image ? (web ? 1 : minZoom(frame, image)) : 1;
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

  // Site: zoom pelos botões − + e pela rodinha do mouse (no computador não há "dois dedos")
  function zoomBy(factor: number) {
    if (!image) return;
    zoom.value = Math.min(CROP_ZOOM_MAX, Math.max(lowest, zoom.value * factor));
    clampOffsets();
  }
  const frameRef = useRef<View>(null);
  // Site: arrastar com o mouse move a imagem dentro do quadro
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const clampRef = useRef(clampOffsets);
  clampRef.current = clampOffsets;
  const zoomByRef = useRef(zoomBy);
  zoomByRef.current = zoomBy;
  useEffect(() => {
    if (Platform.OS !== "web" || !visible) return;
    const node = frameRef.current as unknown as HTMLElement | null;
    if (!node?.addEventListener) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomByRef.current(e.deltaY < 0 ? 1.08 : 1 / 1.08);
    };
    const onDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      dragRef.current = { x: e.clientX, y: e.clientY, tx: tx.value, ty: ty.value };
      node.style.cursor = "grabbing";
    };
    const onMove = (e: MouseEvent) => {
      const start = dragRef.current;
      if (!start) return;
      tx.value = start.tx + (e.clientX - start.x);
      ty.value = start.ty + (e.clientY - start.y);
      clampRef.current();
    };
    const onUp = () => {
      dragRef.current = null;
      node.style.cursor = "grab";
    };
    node.style.cursor = "grab";
    node.addEventListener("wheel", onWheel, { passive: false });
    node.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      node.removeEventListener("wheel", onWheel);
      node.removeEventListener("mousedown", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [visible, image, tx, ty]);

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
          {Platform.OS === "web"
            ? "Arraste a imagem para escolher o corte. Use a rodinha do mouse ou os botões − e + para aproximar ou afastar."
            : "Arraste para mover e use dois dedos para aproximar ou afastar."}
        </Text>

        <MaybeGestures enabled={!web} gesture={Gesture.Simultaneous(pan, pinch)}>
          <View
            ref={frameRef}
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
        </MaybeGestures>

        <View style={styles.tools}>
          {Platform.OS === "web" && (
            <TouchableOpacity
              onPress={() => zoomBy(1 / 1.2)}
              disabled={!image}
              style={[styles.zoomButton, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}
              accessibilityLabel="Afastar"
            >
              <Ionicons name="remove" size={18} color={colors.textPrimary} />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={reset} hitSlop={8} style={styles.reset} disabled={!image}>
            {/* TEXTO EDITÁVEL */}
            <Text style={{ color: colors.accent, fontSize: 12, fontWeight: "600" }}>Centralizar</Text>
          </TouchableOpacity>
          {Platform.OS === "web" && (
            <TouchableOpacity
              onPress={() => zoomBy(1.2)}
              disabled={!image}
              style={[styles.zoomButton, { borderColor: colors.cardBorder, backgroundColor: colors.card }]}
              accessibilityLabel="Aproximar"
            >
              <Ionicons name="add" size={18} color={colors.textPrimary} />
            </TouchableOpacity>
          )}
        </View>

        <View style={[styles.buttons, wide && { width: frame.width, alignSelf: "center" }]}>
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

// No celular os gestos (arrastar e pinça) vêm do gesture-handler; no site o arrasto e a
// rodinha do mouse são tratados direto na página (acima), sem o detector de gestos.
function MaybeGestures({ enabled, gesture, children }: { enabled: boolean; gesture: ReturnType<typeof Gesture.Simultaneous>; children: React.ReactElement }) {
  return enabled ? <GestureDetector gesture={gesture}>{children}</GestureDetector> : children;
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  title: { fontSize: 18, fontWeight: "700", marginBottom: 6 },
  hint: { fontSize: 12, textAlign: "center", marginBottom: 20, lineHeight: 17 },
  frame: { overflow: "hidden", borderWidth: 2, alignItems: "center", justifyContent: "center" },
  tools: { flexDirection: "row", alignItems: "center", gap: 18, marginTop: 14 },
  reset: { paddingVertical: 4 },
  zoomButton: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  buttons: { flexDirection: "row", gap: 12, marginTop: 24, alignSelf: "stretch" },
  button: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 8, paddingVertical: 12 },
  remove: { marginTop: 18, paddingVertical: 4 },
});
