import React, { useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Modal,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "../theme/ThemeContext";

// Galeria da página do jogo: miniaturas em uma fileira que rola para o lado.
// Tocar numa foto abre a tela cheia, onde se passa de uma para outra deslizando.
const THUMB_WIDTH = 200;
const THUMB_HEIGHT = (THUMB_WIDTH * 9) / 16;

type Props = { screenshots: string[] };

// Fotos da Steam têm uma versão menor no mesmo endereço; a miniatura usa ela
// para não baixar a imagem Full HD só para mostrar 200px.
function thumbnailOf(uri: string): string {
  return uri.replace(/\.1920x1080\.jpg$/, ".600x338.jpg");
}

export default function ScreenshotGallery({ screenshots }: Props) {
  const { colors } = useAppTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [openAt, setOpenAt] = useState<number | null>(null);
  const [current, setCurrent] = useState(0);
  const pagerRef = useRef<FlatList<string>>(null);

  if (screenshots.length === 0) return null;

  const open = (index: number) => {
    setCurrent(index);
    setOpenAt(index);
  };

  const onPageScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setCurrent(Math.round(e.nativeEvent.contentOffset.x / width));

  return (
    <View>
      {/* TEXTO EDITÁVEL */}
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Fotos</Text>
      <FlatList
        horizontal
        data={screenshots}
        keyExtractor={(uri, i) => `${i}-${uri}`}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        renderItem={({ item, index }) => (
          <TouchableOpacity onPress={() => open(index)} activeOpacity={0.8}>
            <Image
              source={{ uri: thumbnailOf(item) }}
              style={[styles.thumb, { backgroundColor: colors.card }]}
              contentFit="cover"
              transition={150}
            />
          </TouchableOpacity>
        )}
      />

      <Modal visible={openAt !== null} transparent animationType="fade" onRequestClose={() => setOpenAt(null)}>
        <View style={styles.viewer}>
          <FlatList
            ref={pagerRef}
            horizontal
            pagingEnabled
            data={screenshots}
            keyExtractor={(uri, i) => `full-${i}-${uri}`}
            initialScrollIndex={openAt ?? 0}
            getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onPageScroll}
            renderItem={({ item }) => (
              <View style={{ width, height, justifyContent: "center" }}>
                <Image source={{ uri: item }} style={{ width, height: height * 0.8 }} contentFit="contain" />
              </View>
            )}
          />
          <View style={[styles.viewerBar, { top: insets.top + 8 }]} pointerEvents="box-none">
            <Text style={styles.counter}>
              {current + 1} / {screenshots.length}
            </Text>
            <TouchableOpacity onPress={() => setOpenAt(null)} hitSlop={12} style={styles.close}>
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 13, fontWeight: "600", marginTop: 10, marginBottom: 6 },
  row: { gap: 8, paddingBottom: 4 },
  thumb: { width: THUMB_WIDTH, height: THUMB_HEIGHT, borderRadius: 8 },
  viewer: { flex: 1, backgroundColor: "rgba(0,0,0,0.95)" },
  viewerBar: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  counter: { color: "#FFFFFF", fontSize: 13 },
  close: { padding: 4 },
});
