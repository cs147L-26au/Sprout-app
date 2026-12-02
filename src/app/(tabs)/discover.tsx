import { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useTourTarget } from "../../tour/useTourTarget";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SvgXml } from "react-native-svg";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
import { useHomeData, homeActions } from "../../data/homeGardens";
import { gardenImages } from "../../data/gardenImages";
import { SearchIcon } from "../../components/TabIcon";
import { plantSvg } from "../../data/plantSvg";
import catalog from "../../../server/data/curated-restaurants.json";

const CHIPS = ["All", "Coffee", "Food", "Bakery", "Boba", "Dessert"] as const;

const chipToCategory: Record<string, string> = {
  Coffee: "coffee",
  Food: "food",
  Bakery: "bakery",
  Boba: "boba",
  Dessert: "dessert",
};

const mockDistances: Record<string, string> = {
  "blue-bottle-university-avenue": "0.3 mi",
  "joe-and-the-juice-hamilton": "0.5 mi",
  "ramen-nagi-palo-alto": "0.6 mi",
  "wildseed-palo-alto": "0.8 mi",
  "sushi-house-palo-alto": "0.9 mi",
  "philz-forest-avenue": "0.4 mi",
  "manresa-bread-palo-alto": "0.7 mi",
  "antoines-cookie-shop-palo-alto": "0.8 mi",
  "boba-guys-palo-alto": "0.8 mi",
  "goodthing-coffee-palo-alto": "0.6 mi",
  "penny-ice-creamery-palo-alto": "0.8 mi",
};

const gardenCategoryMap = new Map(
  catalog.restaurants.map(r => [r.id, r.categories as string[]])
);

function JoinButton({ gardenId, joined }: { gardenId: string; joined: boolean }) {
  return (
    <Pressable
      onPress={() => homeActions.toggleMembership(gardenId)}
      style={[styles.joinBtn, joined && styles.joinBtnJoined]}
      accessibilityRole="button"
      accessibilityLabel={joined ? "Joined" : "Join garden"}
      hitSlop={8}
    >
      <Text style={[styles.joinBtnText, joined && styles.joinBtnTextJoined]}>
        {joined ? "Joined" : "Join"}
      </Text>
    </Pressable>
  );
}

export default function DiscoverScreen() {
  const insets = useSafeAreaInsets();
  const data = useHomeData();
  const [query, setQuery] = useState("");
  const [activeChip, setActiveChip] = useState("All");

  const { ref: headerRef, onLayout: headerLayout } = useTourTarget('discover-header');

  const filtered = useMemo(() => {
    return data.gardens.filter(garden => {
      const cats = gardenCategoryMap.get(garden.id) ?? [];
      const matchesChip = activeChip === "All" || cats.includes(chipToCategory[activeChip] ?? "");
      const q = query.toLowerCase().trim();
      const matchesQuery =
        !q ||
        garden.name.toLowerCase().includes(q) ||
        garden.categories.toLowerCase().includes(q);
      return matchesChip && matchesQuery;
    });
  }, [query, activeChip, data.gardens]);

  const isSearching = query.trim().length > 0;
  const featured = !isSearching ? filtered.find(g => gardenImages[g.id]) : null;
  const listGardens = isSearching ? filtered : filtered.filter(g => g.id !== featured?.id);

  const goToGarden = (id: string) =>
    router.push({ pathname: "/garden/[gardenId]", params: { gardenId: id } });

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      {/* Dark green header */}
      <View
        ref={headerRef}
        onLayout={headerLayout}
        style={[styles.header, { paddingTop: insets.top + 10 }]}
      >
        <Text style={styles.kicker}>Explore gardens near you</Text>
        <Text style={styles.pageTitle}>Discover</Text>

        {/* Search bar */}
        <View style={styles.searchBar}>
          <SearchIcon color={colors.text.tertiary} size={18} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search cafes, food, boba"
            placeholderTextColor={colors.text.tertiary}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>

        {/* Category chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {CHIPS.map(chip => (
            <Pressable
              key={chip}
              onPress={() => setActiveChip(chip)}
              style={[styles.chip, activeChip === chip && styles.chipActive]}
            >
              <Text style={[styles.chipText, activeChip === chip && styles.chipTextActive]}>
                {chip}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* White content wrapper */}
      <View style={styles.contentWrapper}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 110 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Search results count */}
          {isSearching && filtered.length > 0 && (
            <Text style={styles.resultsCount}>
              {filtered.length} result{filtered.length !== 1 ? "s" : ""}
            </Text>
          )}

          {/* Empty state */}
          {filtered.length === 0 && (
            <View style={styles.emptyState}>
              <SvgXml xml={plantSvg.sprout} width={64} height={80} pointerEvents="none" />
              <Text style={styles.emptyTitle}>No gardens match "{query}"</Text>
              <Text style={styles.emptyBody}>Try a different search or browse all gardens.</Text>
              <Pressable
                onPress={() => { setQuery(""); setActiveChip("All"); }}
                style={styles.clearBtn}
                accessibilityRole="button"
              >
                <Text style={styles.clearBtnText}>Clear search</Text>
              </Pressable>
            </View>
          )}

          {/* Recommended for you — only when not searching */}
          {!isSearching && featured && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recommended for you</Text>
              </View>
              <Pressable
                onPress={() => goToGarden(featured.id)}
                style={({ pressed }) => [styles.featuredCard, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`Open ${featured.name}`}
              >
                <Image source={gardenImages[featured.id]!} style={styles.featuredPhoto} />
                <View style={styles.featuredBody}>
                  <View style={styles.featuredRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.gardenName}>{featured.name}</Text>
                      <Text style={styles.gardenMeta}>
                        {featured.categories}
                        {featured.price ? ` · ${featured.price}` : ""}
                        {" · "}{mockDistances[featured.id] ?? "1 mi"}
                      </Text>
                    </View>
                    <JoinButton gardenId={featured.id} joined={data.joinedIds.includes(featured.id)} />
                  </View>
                </View>
              </Pressable>
            </>
          )}

          {/* Near you / Results list */}
          {listGardens.length > 0 && (
            <>
              {!isSearching && (
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Near you</Text>
                  <Text style={styles.sectionSub}>Within 3 mi</Text>
                </View>
              )}
              <View style={styles.listCard}>
                {listGardens.map((garden, i) => (
                  <View key={garden.id}>
                    {i > 0 && <View style={styles.separator} />}
                    <Pressable
                      onPress={() => goToGarden(garden.id)}
                      style={({ pressed }) => [styles.listRow, pressed && styles.pressed]}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${garden.name}`}
                    >
                      {gardenImages[garden.id] ? (
                        <Image source={gardenImages[garden.id]!} style={styles.listPhoto} />
                      ) : (
                        <View style={styles.listPhotoPlaceholder} />
                      )}
                      <View style={styles.listBody}>
                        <Text style={styles.gardenName} numberOfLines={1}>{garden.name}</Text>
                        <Text style={styles.gardenMeta} numberOfLines={1}>
                          {garden.categories}
                          {garden.price ? ` · ${garden.price}` : ""}
                          {" · "}{mockDistances[garden.id] ?? "1 mi"}
                        </Text>
                      </View>
                      <JoinButton gardenId={garden.id} joined={data.joinedIds.includes(garden.id)} />
                    </Pressable>
                  </View>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.brand.forest },

  // Header
  header: {
    backgroundColor: colors.brand.forest,
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 10,
  },
  kicker: { ...typography.small, color: colors.text.onBrandSecondary },
  pageTitle: { ...typography.display, color: colors.text.onBrand },

  // Search bar
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.bg.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.text.primary,
    padding: 0,
  },

  // Chips
  chips: { gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  chipActive: { backgroundColor: colors.bg.card },
  chipText: { ...typography.smallStrong, color: colors.text.onBrandSecondary },
  chipTextActive: { color: colors.text.accent },

  // White content wrapper
  contentWrapper: {
    flex: 1,
    backgroundColor: colors.bg.page,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -4,
    overflow: "hidden",
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, gap: 10 },

  // Section headers
  sectionHeader: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  sectionTitle: { ...typography.heading, color: colors.text.primary },
  sectionSub: { ...typography.small, color: colors.text.secondary },

  resultsCount: { ...typography.small, color: colors.text.secondary },

  // Featured card
  featuredCard: { backgroundColor: colors.bg.card, borderRadius: 16, overflow: "hidden" },
  featuredPhoto: { width: "100%", height: 180, resizeMode: "cover" },
  featuredBody: { padding: 14 },
  featuredRow: { flexDirection: "row", alignItems: "center", gap: 12 },

  // List card
  listCard: { backgroundColor: colors.bg.card, borderRadius: 16, overflow: "hidden" },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginHorizontal: 16 },
  listRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  listPhoto: { width: 56, height: 56, borderRadius: 10, resizeMode: "cover", flexShrink: 0 },
  listPhotoPlaceholder: { width: 56, height: 56, borderRadius: 10, backgroundColor: colors.bg.inset, flexShrink: 0 },
  listBody: { flex: 1 },

  // Garden text
  gardenName: { ...typography.bodyStrong, color: colors.text.primary },
  gardenMeta: { ...typography.small, color: colors.text.secondary, marginTop: 2 },

  // Join button
  joinBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: colors.brand.forest,
    flexShrink: 0,
  },
  joinBtnJoined: { backgroundColor: colors.state.positiveBg },
  joinBtnText: { ...typography.smallStrong, color: colors.text.onBrand },
  joinBtnTextJoined: { color: colors.state.positive },

  // Empty state
  emptyState: { alignItems: "center", paddingVertical: 48, gap: 12 },
  emptyTitle: { ...typography.bodyStrong, color: colors.text.primary, textAlign: "center" },
  emptyBody: { ...typography.small, color: colors.text.secondary, textAlign: "center" },
  clearBtn: {
    marginTop: 4,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.brand.forest,
  },
  clearBtnText: { ...typography.smallStrong, color: colors.text.onBrand },

  pressed: { opacity: 0.65 },
});
