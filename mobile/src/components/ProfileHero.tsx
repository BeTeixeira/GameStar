import React from "react";
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/ThemeContext";
import { Game, ImageCrop, LibraryStatus } from "../types";
import { Layout, WEB_CONTENT_MAX_WIDTH } from "../utils/useLayout";
import StarBackground from "./StarBackground";
import CroppedImage from "./CroppedImage";
import AvatarWithBorder from "./AvatarWithBorder";
import StyledName from "./StyledName";
import BadgeImage from "./BadgeImage";
import ShelfCover from "./ShelfCover";

type Props = {
  layout: Exclude<Layout, "phone">;
  bannerUri: string | null;
  bannerCrop: ImageCrop | null;
  onChangeBanner?: () => void; // só no próprio perfil: botão "Trocar fundo"
  onAdjustBanner?: () => void; // só no próprio perfil, com fundo: botão "Ajustar fundo" (corte e zoom)
  avatarUrl: string | null;
  avatarCrop: ImageCrop | null;
  borderId: string | null;
  onChangeAvatar?: () => void; // só no próprio perfil: tocar na foto troca
  onAdjustAvatar?: () => void; // só no próprio perfil, com foto: botão de ajustar (corte e zoom)
  uploading?: "avatar" | "banner" | null;
  name: string;
  nameStyleId: string | null;
  subtitle: string; // ex.: "@bernardo · desde dez/2026"
  tags?: React.ReactNode; // selo de especialista/admin
  bio?: string | null;
  badges: string[]; // ids das badges equipadas
  stats: { value: number | string; label: string }[];
  actions?: React.ReactNode; // botões à direita dos números
  featured: Game[]; // até 9 capas em "Em destaque"
  statuses: Record<string, LibraryStatus>;
  ratingFor: (gameId: string) => number | undefined;
  onOpenGame: (gameId: string) => void;
  onEditFeatured?: () => void; // só no próprio perfil: link "Editar"
};

// ============================================================
// TOPO DO PERFIL NO SITE (tela larga) — usado no próprio perfil e no perfil público.
//   banner largo (ou o fundo estrelado do app, quando a pessoa não escolheu um);
//   avatar grande, nome, @usuário e as badges equipadas na mesma linha;
//   números à esquerda e botões à direita;
//   "Em destaque" com até 9 capas numa linha.
// No celular o perfil continua o do app.
// ============================================================
export default function ProfileHero(props: Props) {
  const { colors } = useAppTheme();
  const { layout, featured, statuses, ratingFor, onOpenGame } = props;
  const columns = layout === "desktop" ? 9 : 5;
  const avatarSize = layout === "desktop" ? 136 : 112;
  const shown = featured.slice(0, columns);

  return (
    <View>
      {/* BANNER */}
      <View style={[styles.banner, { height: layout === "desktop" ? 340 : 280 }]}>
        {props.bannerUri ? <CroppedImage uri={props.bannerUri} crop={props.bannerCrop} /> : <StarBackground />}
        {props.uploading === "banner" && <ActivityIndicator color="#FFFFFF" style={styles.spinner} />}
        {props.onChangeBanner && (
          <View style={styles.inner}>
            <View style={styles.bannerButtons}>
              {props.onAdjustBanner && (
                <Pressable
                  onPress={props.onAdjustBanner}
                  disabled={!!props.uploading}
                  style={[styles.bannerButton, { borderColor: colors.accent, backgroundColor: colors.background + "B3" }]}
                  accessibilityRole="button"
                >
                  <Ionicons name="crop-outline" size={15} color={colors.accent} />
                  {/* TEXTO EDITÁVEL */}
                  <Text style={[styles.bannerButtonText, { color: colors.accent }]}>Ajustar fundo</Text>
                </Pressable>
              )}
              <Pressable
                onPress={props.onChangeBanner}
                disabled={!!props.uploading}
                style={[styles.bannerButton, { borderColor: colors.accent, backgroundColor: colors.background + "B3" }]}
                accessibilityRole="button"
              >
                <Ionicons name="image-outline" size={15} color={colors.accent} />
                {/* TEXTO EDITÁVEL */}
                <Text style={[styles.bannerButtonText, { color: colors.accent }]}>Trocar fundo</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      <View style={[styles.inner, styles.body]}>
        {/* AVATAR + NOME + BADGES */}
        <View style={styles.identityRow}>
          <Pressable
            onPress={props.onChangeAvatar}
            disabled={!props.onChangeAvatar || !!props.uploading}
            // outlineStyle: sem o quadrado branco de foco do navegador depois do clique
            style={[{ marginTop: -avatarSize / 2 }, styles.noOutline]}
            accessibilityLabel={props.onChangeAvatar ? "Trocar foto de perfil" : undefined}
          >
            <AvatarWithBorder
              avatarUrl={props.avatarUrl}
              crop={props.avatarCrop}
              name={props.name}
              size={avatarSize}
              borderId={props.borderId}
              borderColor={colors.background}
            />
            {props.onAdjustAvatar && (
              // Ajustar a foto atual (corte e zoom)
              <Pressable
                onPress={props.onAdjustAvatar}
                disabled={!!props.uploading}
                style={[styles.cameraBadge, styles.adjustBadge, styles.noOutline, { backgroundColor: colors.card, borderColor: colors.background }]}
                accessibilityRole="button"
                accessibilityLabel="Ajustar foto de perfil"
              >
                <Ionicons name="crop-outline" size={15} color={colors.textPrimary} />
              </Pressable>
            )}
            {props.onChangeAvatar && (
              <View style={[styles.cameraBadge, { backgroundColor: colors.accent, borderColor: colors.background }]}>
                {props.uploading === "avatar" ? (
                  <ActivityIndicator size="small" color={colors.onAccent} />
                ) : (
                  <Ionicons name="camera" size={15} color={colors.onAccent} />
                )}
              </View>
            )}
          </Pressable>
          <View style={styles.nameBlock}>
            <StyledName text={props.name} styleId={props.nameStyleId} scale={0.75} style={styles.name} />
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{props.subtitle}</Text>
            {props.tags}
          </View>
          {props.badges.length > 0 && (
            <View style={styles.badges} accessibilityLabel={`${props.badges.length} badges equipadas`}>
              {props.badges.map((id) => (
                <BadgeImage key={id} id={id} size={46} />
              ))}
            </View>
          )}
        </View>
        {!!props.bio && <Text style={[styles.bio, { color: colors.textPrimary }]}>{props.bio}</Text>}

        {/* NÚMEROS + BOTÕES */}
        <View style={styles.statsRow}>
          <View style={styles.stats}>
            {props.stats.map((s) => (
              <View key={s.label}>
                <Text style={[styles.statValue, { color: colors.textPrimary }]}>{s.value}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{s.label}</Text>
              </View>
            ))}
          </View>
          {props.actions && <View style={styles.actions}>{props.actions}</View>}
        </View>

        {/* EM DESTAQUE */}
        {(shown.length > 0 || props.onEditFeatured) && (
          <View style={styles.featured}>
            <View style={styles.featuredHead}>
              {/* TEXTO EDITÁVEL */}
              <Text style={[styles.featuredTitle, { color: colors.textPrimary }]}>Em destaque</Text>
              {props.onEditFeatured && (
                <Pressable onPress={props.onEditFeatured} accessibilityRole="button">
                  <Text style={{ color: colors.accent, fontSize: 13, fontWeight: "600" }}>Editar</Text>
                </Pressable>
              )}
            </View>
            {shown.length === 0 ? (
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Escolha até 3 jogos para mostrar aqui.</Text>
            ) : (
              <View style={styles.covers}>
                {shown.map((g) => (
                  <ShelfCover
                    key={g.id}
                    game={g}
                    inList={!!statuses[g.id]}
                    myRating={ratingFor(g.id)}
                    onPress={() => onOpenGame(g.id)}
                  />
                ))}
                {Array.from({ length: columns - shown.length }, (_, i) => (
                  <View key={`blank-${i}`} style={{ flex: 1 }} />
                ))}
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { width: "100%", overflow: "hidden" },
  spinner: { position: "absolute", top: "45%", alignSelf: "center" },
  inner: { width: "100%", maxWidth: WEB_CONTENT_MAX_WIDTH + 200, alignSelf: "center", paddingHorizontal: 40 },
  bannerButtons: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 18 },
  bannerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  bannerButtonText: { fontSize: 14, fontWeight: "600" },
  body: { gap: 18, paddingBottom: 8 },
  identityRow: { flexDirection: "row", alignItems: "flex-start", gap: 20 },
  cameraBadge: {
    position: "absolute",
    right: 4,
    bottom: 4,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  adjustBadge: { right: undefined, left: 4 },
  noOutline: { outlineStyle: "none" } as object,
  nameBlock: { flex: 1, paddingTop: 10, gap: 4 },
  name: { maxWidth: 520 },
  subtitle: { fontSize: 15 },
  badges: { flexDirection: "row", gap: 14, paddingTop: 10 },
  bio: { fontSize: 14, lineHeight: 20, maxWidth: 720 },
  statsRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap" },
  stats: { flexDirection: "row", gap: 30 },
  statValue: { fontSize: 20, fontWeight: "800" },
  statLabel: { fontSize: 13 },
  actions: { flexDirection: "row", gap: 10 },
  featured: { gap: 12 },
  featuredHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  featuredTitle: { fontSize: 18, fontWeight: "700" },
  covers: { flexDirection: "row", gap: 16 },
});
