import React, { useState } from "react";
import { LayoutChangeEvent, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { ImageCrop } from "../types";
import { placeImage, Size } from "../utils/crop";

type Props = {
  uri: string;
  crop: ImageCrop | null; // null = centralizada, preenchendo o quadro
};

// Tamanho original de cada imagem já carregada: evita "pular" ao voltar para a tela
const imageSizes = new Map<string, Size>();

// Imagem enquadrada (foto ou fundo do perfil). Ocupa o pai inteiro: o pai define o
// tamanho e o formato (redondo, 16:9...) e precisa ter overflow "hidden".
// Enquanto não sabe o tamanho da imagem, mostra centralizada (como contentFit "cover").
export default function CroppedImage({ uri, crop }: Props) {
  const [frame, setFrame] = useState<Size | null>(null);
  const [image, setImage] = useState<Size | null>(imageSizes.get(uri) ?? null);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setFrame({ width, height });
  };

  const placement = frame && image && frame.width > 0 ? placeImage(frame, image, crop) : null;

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="none">
      <Image
        source={{ uri }}
        style={placement ? { position: "absolute", ...placement } : StyleSheet.absoluteFill}
        contentFit="cover"
        autoplay
        transition={150}
        onLoad={(e) => {
          const size = { width: e.source.width, height: e.source.height };
          if (!size.width || !size.height) return;
          imageSizes.set(uri, size);
          setImage(size);
        }}
      />
    </View>
  );
}
