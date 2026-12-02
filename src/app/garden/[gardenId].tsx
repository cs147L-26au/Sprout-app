import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useTourTarget } from "../../tour/useTourTarget";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { BlurView } from "expo-blur";
import { SvgXml } from "react-native-svg";
import { homeGardens, useHomeData, homeActions, type Plant } from "../../data/homeGardens";
import { gardenImages } from "../../data/gardenImages";
import { plantSvg } from "../../data/plantSvg";
import { SuggestSheet } from "../../components/SuggestSheet";
import { SeedSentAlert } from "../../components/SeedSentAlert";
import { NavigationCard } from "../../components/NavigationCard";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";
import { BackChevronIcon, DotsIcon, ChevronRightIcon } from "../../components/TabIcon";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";

type Stage = keyof typeof plantSvg;

function plantStage(plant: Plant): Stage {
  if (plant.kind === "poll") {
    const total = plant.options.reduce((n, o) => n + o.votes, 0);
    if (total >= 50) return "budding";
    if (total >= 20) return "growing";
    return "sprout";
  }
  if (plant.waters >= 6) return "budding";
  if (plant.waters >= 3) return "growing";
  return "sprout";
}

function openPlant(plant: Plant) {
  if (plant.kind === "poll") {
    router.push({ pathname: "/poll/[pollId]", params: { pollId: plant.id } });
  } else {
    router.push({ pathname: "/discussion/[discussionId]", params: { discussionId: plant.id } });
  }
}

function GlassBtn({ onPress, children, style }: { onPress: () => void; children: React.ReactNode; style?: object }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" style={[styles.glassBtn, style]}>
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
  const garden = homeGardens.find(g => g.id === gardenId);

  useEffect(() => { if (garden) homeActions.visit(garden.id); }, [garden]);

  const [showSheet, setShowSheet] = useState(false);
  const [showAlert, setShowAlert] = useState(false);

  // ScrollView ref used by tour targets below the fold so they can auto-scroll into view.
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const { ref: tileGridRef, onLayout: tileGridLayout } = useTourTarget('garden-tile-grid');
  const { ref: seedTrayRef, onLayout: seedTrayLayout } = useTourTarget('garden-seed-tray', scrollRef);
  const { ref: suggestRef, onLayout: suggestLayout } = useTourTarget('garden-suggest-btn', scrollRef);

  if (!garden) {
    return (
      <PlaceholderScreen title="Garden not found" description="This garden is not available.">
        <NavigationCard href="/" title="Go to Home" />
      </PlaceholderScreen>
    );
  }

  const joined = data.joinedIds.includes(garden.id);
  const plants = data.plants.filter(p => p.restaurantId === garden.id);
  const blooms = data.blooms.filter(b => b.restaurantId === garden.id);
  const seedCount = data.seeds.filter(s => s.restaurantId === garden.id).length;
  const currentUser = data.users.find(u => u.id === data.currentUserId);
  const displayName = currentUser
    ? `${currentUser.name.split(" ")[0]} ${currentUser.name.split(" ")[1]?.[0] ?? ""}.`
    : "You";

  // 4-col tile sizing inside card (card has 16px padding each side)
  const TILE_GAP = 8;
  const CARD_PAD = 16;
  const OUTER_PAD = 20;
  const tileSize = (width - OUTER_PAD * 2 - CARD_PAD * 2 - TILE_GAP * 3) / 4;

  const handleSend = (text: string) => {
    homeActions.addSeed(garden.id, text);
    setShowSheet(false);
    setShowAlert(true);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.brand.forest }]}>
      {/* Hero image */}
      <View style={[styles.hero, { width, height: 220 }]}>
        {gardenImages[garden.id] ? (
          <Image source={gardenImages[garden.id]} style={[styles.heroImage, { width }]} resizeMode="cover" />
        ) : (
          <View style={[styles.heroImage, { width, backgroundColor: colors.bg.inset }]} />
        )}
        <GlassBtn onPress={() => router.back()} style={{ position: "absolute", top: insets.top + 10, left: 16 }}>
          <BackChevronIcon color={colors.text.onBrand} size={20} />
        </GlassBtn>
        <GlassBtn onPress={() => {}} style={{ position: "absolute", top: insets.top + 10, right: 16 }}>
          <DotsIcon color={colors.text.onBrand} size={20} />
        </GlassBtn>
      </View>

      {/* Info band */}
      <View style={styles.infoBand}>
        <View style={styles.infoBandRow}>
          <Text style={styles.gardenName} numberOfLines={1}>{garden.name}</Text>
          <Pressable
            onPress={() => homeActions.toggleMembership(garden.id)}
            style={[styles.joinedPill, !joined && styles.joinPill]}
            accessibilityRole="button"
          >
            <Text style={[styles.joinedLabel, !joined && styles.joinLabel]}>
              {joined ? "Joined ▾" : "Join"}
            </Text>
          </Pressable>
        </View>
        <Text style={styles.categories} numberOfLines={1}>{garden.categories}</Text>
      </View>

      {/* Beige content area overlapping the green info band */}
      <View style={styles.contentWrapper}>
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
        >

          {/* Garden card — "Garden" title is inside the card */}
          <View style={styles.card} ref={tileGridRef} onLayout={tileGridLayout}>
            <Text style={styles.cardTitle}>Garden</Text>
            {plants.length === 0 ? (
              <Text style={styles.emptyText}>No plants yet — suggest an idea below.</Text>
            ) : (
              <View style={styles.tileGrid}>
                {plants.map(plant => (
                  <Pressable
                    key={plant.id}
                    onPress={() => openPlant(plant)}
                    style={({ pressed }) => [styles.tile, { width: tileSize, opacity: pressed ? 0.7 : 1 }]}
                    accessibilityRole="button"
                    accessibilityLabel={plant.title}
                  >
                    <SvgXml xml={plantSvg[plantStage(plant)]} width={tileSize * 0.75} height={tileSize * 0.9} pointerEvents="none" />
                    <Text style={styles.tileLabel} numberOfLines={2}>{plant.title}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* "See the full collection" — standalone row below the garden card */}
          {blooms.length > 0 && (
            <Pressable
              onPress={() => router.push({ pathname: "/collection/[gardenId]", params: { gardenId: garden.id } })}
              style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
              accessibilityRole="link"
            >
              <Text style={styles.linkLabel}>See the full collection ({blooms.length})</Text>
              <ChevronRightIcon color={colors.text.secondary} size={18} />
            </Pressable>
          )}

          {/* Plants card — "Plants" title inside the card */}
          {plants.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Plants</Text>
              {plants.map((plant, i) => (
                <View key={plant.id}>
                  {i > 0 && <View style={styles.separator} />}
                  <Pressable
                    onPress={() => openPlant(plant)}
                    style={({ pressed }) => [styles.plantRow, pressed && styles.pressed]}
                    accessibilityRole="button"
                  >
                    <View style={styles.plantThumb}>
                      <SvgXml xml={plantSvg[plantStage(plant)]} width={40} height={48} pointerEvents="none" />
                    </View>
                    <View style={styles.plantInfo}>
                      <Text style={styles.plantTitle} numberOfLines={2}>{plant.title}</Text>
                      <Text style={styles.plantKind}>{plant.kind === "poll" ? "Poll" : "Discussion"}</Text>
                    </View>
                    <ChevronRightIcon color={colors.text.tertiary} size={18} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {/* Seed tray */}
          <View style={styles.card} ref={seedTrayRef} onLayout={seedTrayLayout}>
            <Text style={styles.cardTitle}>Seed tray</Text>
            <Text style={styles.seedDesc}>
              {garden.name} picks seeds from here to plant. Upvote ideas you'd like to see.
            </Text>
            <View ref={suggestRef} onLayout={suggestLayout}>
              <Pressable onPress={() => setShowSheet(true)} style={styles.suggestBtn} accessibilityRole="button">
                <Text style={styles.suggestLabel}>Suggest an idea</Text>
              </Pressable>
            </View>
            <Pressable
              onPress={() => router.push({ pathname: "/seedtray/[gardenId]", params: { gardenId: garden.id } })}
              style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
              accessibilityRole="link"
            >
              <Text style={styles.linkLabel}>See all seeds{seedCount > 0 ? ` (${seedCount})` : ""}</Text>
              <ChevronRightIcon color={colors.text.secondary} size={18} />
            </Pressable>
          </View>

        </ScrollView>
      </View>

      {/* Modals */}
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
  screen: { flex: 1 },

  // Hero
  hero: { overflow: "hidden" },
  heroImage: { height: 220 },

  // Glass button
  glassBtn: {
    width: 38, height: 38, borderRadius: 19, overflow: "hidden",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18, shadowRadius: 6, elevation: 4,
  },

  // Info band — extra bottom padding so card overlaps deeply into green
  infoBand: {
    backgroundColor: colors.brand.forest,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 64,
    gap: 4,
  },
  infoBandRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  gardenName: { ...typography.display, color: colors.text.onBrand, flex: 1 },
  joinedPill: {
    backgroundColor: "rgba(255,255,255,0.18)", borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 6,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.35)",
  },
  joinPill: { backgroundColor: colors.text.onBrand },
  joinedLabel: { ...typography.smallStrong, color: colors.text.onBrand },
  joinLabel: { ...typography.smallStrong, color: colors.brand.forest },
  categories: { ...typography.small, color: colors.text.onBrandSecondary },

  // Content wrapper overlaps info band by 52px with rounded top corners
  contentWrapper: {
    flex: 1,
    backgroundColor: colors.bg.page,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -52,
    overflow: "hidden",
  },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, gap: 10 },

  // Section label (above each card)
  sectionLabel: { ...typography.heading, color: colors.text.primary, marginBottom: 2 },

  // Cards
  card: { backgroundColor: colors.bg.card, borderRadius: 16, padding: 16, gap: 12 },
  cardTitle: { ...typography.heading, color: colors.text.primary },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  pressed: { opacity: 0.65 },

  // Tile grid
  tileGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: {
    backgroundColor: colors.bg.inset, borderRadius: 12,
    alignItems: "center", paddingTop: 10, paddingBottom: 8, paddingHorizontal: 4, gap: 4,
  },
  tileLabel: { ...typography.caption, color: colors.text.secondary, textAlign: "center" },
  emptyText: { ...typography.body, color: colors.text.secondary },

  // Link rows (See the full collection / See all seeds)
  linkRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 2 },
  linkLabel: { ...typography.bodyStrong, color: colors.text.primary },

  // Plants list
  plantRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  plantThumb: {
    width: 56, height: 56, borderRadius: 10,
    backgroundColor: colors.bg.inset, alignItems: "center", justifyContent: "center", overflow: "hidden",
  },
  plantInfo: { flex: 1, gap: 2 },
  plantTitle: { ...typography.bodyStrong, color: colors.text.primary },
  plantKind: { ...typography.small, color: colors.text.secondary },

  // Seed tray
  seedDesc: { ...typography.body, color: colors.text.secondary, lineHeight: 22 },
  suggestBtn: {
    backgroundColor: colors.brand.forest, borderRadius: 12, paddingVertical: 14, alignItems: "center",
  },
  suggestLabel: { ...typography.bodyStrong, color: colors.text.inverse },
});
