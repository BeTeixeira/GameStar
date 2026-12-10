import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { useAuth } from "./AuthContext";
import AccentButton from "../components/AccentButton";
import ShareReviewModal from "../components/share/ShareReviewModal";
import { ShareCardData } from "../components/share/ShareCard";

type ShareReviewValue = {
  // Abre a prévia do cartão (ícone de compartilhar nas avaliações da própria pessoa)
  shareReview: (data: ShareCardData) => void;
  // Depois de publicar: "Avaliação publicada!" com o botão Compartilhar
  offerShare: (data: ShareCardData) => void;
};

const ShareReviewContext = createContext<ShareReviewValue>({ shareReview: () => {}, offerShare: () => {} });

// COMPARTILHAR AVALIAÇÃO — fica na raiz do app para abrir de qualquer tela, inclusive depois de
// a tela de escrita fechar ou trocar de rota (análise de especialista).
export function ShareReviewProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useAppTheme();
  const { user } = useAuth();
  const [offer, setOffer] = useState<ShareCardData | null>(null);
  const [sharing, setSharing] = useState<ShareCardData | null>(null);

  const shareReview = useCallback((data: ShareCardData) => setSharing(data), []);
  // espera a janela de escrita fechar antes de abrir o aviso (no Android, abrir uma janela
  // enquanto outra fecha pode falhar)
  const offerShare = useCallback((data: ShareCardData) => {
    setTimeout(() => setOffer(data), 450);
  }, []);
  const value = useMemo(() => ({ shareReview, offerShare }), [shareReview, offerShare]);

  const author = { name: user?.displayName || user?.username || "", avatarUrl: user?.avatarUrl ?? null };

  return (
    <ShareReviewContext.Provider value={value}>
      {children}
      <Modal visible={!!offer} transparent animationType="fade" onRequestClose={() => setOffer(null)}>
        <View style={styles.overlay}>
          <View style={[styles.box, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Ionicons name="checkmark-circle" size={40} color={colors.accent} />
            {/* TEXTOS EDITÁVEIS */}
            <Text style={[styles.title, { color: colors.textPrimary }]}>Avaliação publicada!</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: "center" }}>
              Que tal mostrar para os amigos? Gere um cartão para o story ou o feed.
            </Text>
            <AccentButton
              label="Compartilhar"
              icon="share-social-outline"
              style={{ alignSelf: "stretch" }}
              onPress={() => {
                const data = offer;
                setOffer(null);
                // espera o aviso fechar: no Android, abrir uma janela enquanto outra fecha falha
                setTimeout(() => setSharing(data), 350);
              }}
            />
            <TouchableOpacity onPress={() => setOffer(null)} hitSlop={8}>
              <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: "600" }}>Agora não</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <ShareReviewModal data={sharing} author={author} onClose={() => setSharing(null)} />
    </ShareReviewContext.Provider>
  );
}

export function useShareReview() {
  return useContext(ShareReviewContext);
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "#000000AA", alignItems: "center", justifyContent: "center", padding: 24 },
  box: { width: "100%", maxWidth: 360, borderRadius: 16, borderWidth: 1, padding: 20, alignItems: "center", gap: 12 },
  title: { fontSize: 18, fontWeight: "800" },
});
