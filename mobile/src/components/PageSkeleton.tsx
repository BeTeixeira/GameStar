import React from "react";
import { StyleSheet, View } from "react-native";
import { useAppTheme } from "../theme/ThemeContext";
import { useLayout } from "../utils/useLayout";
import Skeleton from "./Skeleton";

type Props = {
  // true: desenha também a barra do cabeçalho do site (tela de abertura, antes de ter usuário)
  withHeader?: boolean;
};

// ============================================================
// ESQUELETO DO CATÁLOGO: o "desenho" da página (destaque, cartões e prateleiras de capas)
// enquanto os dados chegam. Segue o mesmo layout do celular, tablet ou computador.
// O HTML do site (public/index.html) tem uma versão parecida, para antes do JavaScript carregar.
// ============================================================
export default function PageSkeleton({ withHeader = false }: Props) {
  const { colors } = useAppTheme();
  const layout = useLayout();
  const covers = layout === "desktop" ? 8 : layout === "tablet" ? 5 : 3;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {withHeader && layout !== "phone" && (
        <View style={[styles.header, { backgroundColor: colors.headerBackground, borderColor: colors.cardBorder }]}>
          <Skeleton width={120} height={26} />
          {[70, 50, 50, 60, 44].map((w, i) => (
            <Skeleton key={i} width={w} height={14} />
          ))}
        </View>
      )}
      <View style={[styles.body, layout === "phone" && styles.bodyPhone]}>
        <View style={[styles.top, layout === "desktop" && styles.topRow]}>
          <Skeleton height={layout === "phone" ? 180 : 300} radius={16} style={layout === "desktop" && { flex: 2.4 }} />
          {layout !== "phone" && (
            <View style={[styles.side, layout === "desktop" ? { flex: 1 } : styles.sideRow]}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} height={80} radius={12} style={{ flex: 1 }} />
              ))}
            </View>
          )}
        </View>
        {[0, 1].map((shelf) => (
          <View key={shelf} style={styles.shelf}>
            <Skeleton width={140} height={18} />
            <View style={styles.covers}>
              {Array.from({ length: covers }, (_, i) => (
                <Skeleton key={i} height={undefined} radius={10} style={styles.cover} />
              ))}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: "hidden" },
  header: { height: 58, flexDirection: "row", alignItems: "center", gap: 22, paddingHorizontal: 24, borderBottomWidth: 1 },
  body: { padding: 32, gap: 24, width: "100%", maxWidth: 1400, alignSelf: "center" },
  bodyPhone: { padding: 16 },
  top: { gap: 14 },
  topRow: { flexDirection: "row" },
  side: { gap: 12 },
  sideRow: { flexDirection: "row" },
  shelf: { gap: 12 },
  covers: { flexDirection: "row", gap: 14 },
  cover: { flex: 1, aspectRatio: 2 / 3, maxWidth: 150 },
});
