import { PlotPopup } from "../../components/PlotPopup";
import { Photo } from "../../components/Photo";
import { Button } from "../../components/Button";
import { Card } from "../../components/Card";
import { PlotTile } from "../../components/PlotTile";
import { GardenMembershipButton } from "../../components/GardenMembershipButton";
import { AppText } from "../../components/AppText";
import { colors, typography, metrics, radius, space, plotGeometry, iconSize, opacity } from "../../theme";
import React, { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useTourTarget } from "../../tour/useTourTarget";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { BlurView } from "expo-blur";
import { useHomeData, homeActions, type Plant } from "../../data/homeGardens";
import { gardenImages } from "../../data/gardenImages";
import { plantVisual } from "../../data/plantSvg";
import { SuggestSheet } from "../../components/SuggestSheet";
import { SeedSentAlert } from "../../components/SeedSentAlert";
import { NavigationCard } from "../../components/NavigationCard";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";
import { DotsIcon, ChevronRightIcon } from "../../components/TabIcon";
import { BackButton } from "../../components/BackButton";


function openPlant(plant: Plant) {
  if (plant.kind === "poll") {
    router.push({ pathname: "/poll/[pollId]", params: { pollId: plant.id } });
  } else {
    router.push({ pathname: "/discussion/[discussionId]", params: { discussionId: plant.id } });
  }
}

function GlassBtn({ onPress, children, style }: { onPress: () => void; children: React.ReactNode; style?: object }) {
  return (
    <Pressable onPress={onPress} hitSlop={space.sm} accessibilityRole="button" style={[styles.glassBtn, style]}>
      <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.glass.fill }]} />
      {children}
    </Pressable>
  );
}

export default function GardenScreen() {
  const { gardenId } = useLocalSearchParams<{ gardenId: string }>();
  const data = useHomeData();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const garden = data.gardens.find(g => g.id === gardenId);

  useEffect(() => { if (garden) homeActions.visit(garden.id); }, [garden?.id]);

  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [showPlot, setShowPlot] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  const [showAlert, setShowAlert] = useState(false);

  // ScrollView ref used by tour targets below the fold so they can auto-scroll into view.
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const { ref: tileGridRef, onLayout: tileGridLayout } = useTourTarget('garden-tile-grid', scrollRef);
  const { ref: seedTrayRef, onLayout: seedTrayLayout } = useTourTarget('garden-seed-tray', scrollRef);
  const { ref: suggestRef, onLayout: suggestLayout } = useTourTarget('garden-suggest-btn', scrollRef);

  if (!garden) {
    return (
      <PlaceholderScreen title="Garden not found" description="This garden is not available.">
        <NavigationCard href="/" title="Go to Home" />
      </PlaceholderScreen>
    );
  }

  const plants = data.plants.filter(p => p.restaurantId === garden.id);
  const blooms = data.blooms.filter(b => b.restaurantId === garden.id);
  const seedCount = data.seeds.filter(s => s.restaurantId === garden.id).length;
  const currentUser = data.users.find(u => u.id === data.currentUserId);
  const displayName = currentUser
    ? `${currentUser.name.split(" ")[0]} ${currentUser.name.split(" ")[1]?.[0] ?? ""}.`
    : "You";

  const { square: tileSize } = plotGeometry(width);
  const plots = Array.from({ length: metrics.plotColumns * metrics.plotRows }, (_, i) => plants[i]);

  const handleSend = async (text: string) => {
    if (!await homeActions.addSeed(garden.id, text)) return false;
    setShowSheet(false);
    setShowAlert(true);
    return true;
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.brand.forest }]}>
      <ScrollView ref={scrollRef} style={styles.scroll} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + space.xl }}>
      {/* Hero image */}
      <Photo source={gardenImages[garden.id]} style={styles.hero}>
        <BackButton onPress={() => router.back()} style={{ position: "absolute", top: insets.top + space.xs, left: space.screen }} />
        <GlassBtn onPress={() => {}} style={{ position: "absolute", top: insets.top + space.xs, right: space.screen }}>
          <DotsIcon color={colors.text.onBrand} size={iconSize.navigation} />
        </GlassBtn>
      </Photo>

      {/* Info band */}
      <View style={styles.infoBand}>
        <View style={styles.infoBandRow}>
          <AppText style={styles.gardenName} numberOfLines={2} ellipsizeMode="tail">{garden.name}</AppText>
          <GardenMembershipButton gardenId={garden.id} onBrand />
        </View>
        <AppText style={styles.categories} numberOfLines={1}>{garden.categories}</AppText>
      </View>

      {/* Beige content area overlapping the green info band */}
      <View style={styles.contentWrapper}>
        <View style={styles.scrollContent}>

          {/* Garden card — "Garden" title is inside the card */}
          <Card ref={tileGridRef} onLayout={tileGridLayout}>
            <AppText style={styles.cardTitle}>Garden</AppText>
            <View style={styles.tileGrid}>
              {plots.map((plant, i) => <PlotTile key={plant?.id ?? `empty-${i}`} square={tileSize}
                xml={plant ? plantVisual(plant) : undefined} label={plant?.title ?? "Empty plot"}
                onPress={plant ? () => { setSelectedPlantId(plant.id); setShowPlot(true); } : undefined} />)}
            </View>
            <View style={styles.separator} />
            <Pressable
              onPress={() => router.push({ pathname: "/collection/[gardenId]", params: { gardenId: garden.id } })}
              style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]} accessibilityRole="link">
              <AppText style={styles.linkLabel}>See the full collection ({blooms.length})</AppText>
              <ChevronRightIcon color={colors.text.secondary} size={iconSize.row} />
            </Pressable>
          </Card>

          {/* Plants card — "Plants" title inside the card */}
          {plants.length > 0 && (
            <Card>
              <AppText style={styles.cardTitle}>Plants</AppText>
              {plants.map((plant, i) => (
                <View key={plant.id}>
                  {i > 0 && <View style={styles.separator} />}
                  <Pressable
                    onPress={() => openPlant(plant)}
                    style={({ pressed }) => [styles.plantRow, pressed && styles.pressed]}
                    accessibilityRole="button"
                  >
                    <PlotTile square={metrics.plantThumb} xml={plantVisual(plant)} label={plant.title} />
                    <View style={styles.plantInfo}>
                      <AppText style={styles.plantTitle} numberOfLines={1} ellipsizeMode="tail">{plant.title}</AppText>
                      <AppText style={styles.plantKind}>{plant.kind === "poll" ? "Poll" : "Discussion"}</AppText>
                    </View>
                    <ChevronRightIcon color={colors.text.tertiary} size={iconSize.row} />
                  </Pressable>
                </View>
              ))}
            </Card>
          )}

          {/* Seed tray */}
          <Card ref={seedTrayRef} onLayout={seedTrayLayout}>
            <AppText style={styles.cardTitle}>Seed tray</AppText>
            <AppText style={styles.seedDesc}>
              {garden.name} picks seeds from here to plant. Upvote ideas you'd like to see.
            </AppText>
            <View ref={suggestRef} onLayout={suggestLayout}>
              <Button label="Suggest an idea" onPress={() => setShowSheet(true)} />
            </View>
            <Pressable
              onPress={() => router.push({ pathname: "/seedtray/[gardenId]", params: { gardenId: garden.id } })}
              style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
              accessibilityRole="link"
            >
              <AppText style={styles.linkLabel}>See all seeds{seedCount > 0 ? ` (${seedCount})` : ""}</AppText>
              <ChevronRightIcon color={colors.text.secondary} size={iconSize.row} />
            </Pressable>
          </Card>

        </View>
      </View>
      </ScrollView>

      {/* Modals */}
      <PlotPopup plantId={selectedPlantId} visible={showPlot} onClose={() => setShowPlot(false)} onOpenPlant={openPlant} />
      <SuggestSheet
        visible={showSheet}
        gardenName={garden.name}
        userInitials={currentUser?.initials ?? "?"}
        userName={displayName}
        onClose={() => setShowSheet(false)}
        onSend={handleSend}
      />
      <SeedSentAlert
        visible={showAlert}
        gardenName={garden.name}
        onViewTray={() => {
          setShowAlert(false);
          router.push({ pathname: "/seedtray/[gardenId]", params: { gardenId: garden.id, justSent: "1" } });
        }}
        onDone={() => setShowAlert(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minWidth: 0 },

  // Hero
  hero: { width: "100%", aspectRatio: metrics.heroAspectRatio, overflow: "hidden" },

  // Glass button
  glassBtn: {
    width: metrics.glassButton, height: metrics.glassButton, borderRadius: radius.full, overflow: "hidden",
    alignItems: "center", justifyContent: "center",
    shadowColor: colors.shadow.black, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18, shadowRadius: 6, elevation: 4,
  },

  // Info band — extra bottom padding so card overlaps deeply into green
  infoBand: {
    backgroundColor: colors.brand.forest,
    paddingHorizontal: space.screen,
    paddingTop: space.lg,
    paddingBottom: space.md + metrics.headerOverlap,
    gap: space.xs,
  },
  infoBandRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.md },
  gardenName: { ...typography.display, color: colors.text.onBrand, flex: 1, minWidth: 0 },
  categories: { ...typography.small, color: colors.text.onBrandSecondary },

  // The band reaches 56 pt into the first card and scrolls with the page.
  contentWrapper: { marginTop: -metrics.headerOverlap },

  // Scroll
  scroll: { flex: 1, minWidth: 0, backgroundColor: colors.bg.page },
  scrollContent: { paddingHorizontal: space.screen, gap: metrics.cardGap },

  // Section label (above each card)
  sectionLabel: { ...typography.heading, color: colors.text.primary, marginBottom: 2 },

  // Cards
  cardTitle: { ...typography.heading, color: colors.text.accent },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  pressed: { opacity: opacity.pressed },

  // Tile grid
  tileGrid: { flexDirection: "row", flexWrap: "wrap", gap: metrics.plotGap },

  // Link rows (See the full collection / See all seeds)
  linkRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: space.xs },
  linkLabel: { ...typography.smallStrong, color: colors.text.accent, flex: 1, minWidth: 0 },

  // Plants list
  plantRow: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.sm },
  plantInfo: { flex: 1, minWidth: 0, gap: space.xs },
  plantTitle: { ...typography.bodyStrong, color: colors.text.primary },
  plantKind: { ...typography.small, color: colors.text.secondary },

  // Seed tray
  seedDesc: { ...typography.body, color: colors.text.secondary, lineHeight: typography.heading.lineHeight },
});
