import { GardenMembershipButton } from "../../components/GardenMembershipButton";
import { Photo } from "../../components/Photo";
import { Chip } from "../../components/Chip";
import { AppText, AppTextInput } from "../../components/AppText";
import { colors, typography, metrics, radius, space } from "../../theme";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useTourTarget } from "../../tour/useTourTarget";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SvgXml } from "react-native-svg";
import { useHomeData } from "../../data/homeGardens";
import { gardenImages } from "../../data/gardenImages";
import { SearchIcon } from "../../components/TabIcon";
import { plantSvg } from "../../data/plantSvg";
import { fetchBusinesses, type BusinessList } from "../../services/restaurantService";
import categoryLabels from "../../data/restaurantCategories.json";

const CHIPS = ["All", "Coffee", "Food", "Bakery", "Boba", "Dessert"] as const;

const chipToCategory: Record<string, string> = {
  Coffee: "coffee",
  Food: "food",
  Bakery: "bakery",
  Boba: "boba",
  Dessert: "dessert",
};

export default function DiscoverScreen() {
  const insets = useSafeAreaInsets();
  const data = useHomeData();
  const [query, setQuery] = useState("");
  const [activeChip, setActiveChip] = useState("All");

  const [businesses, setBusinesses] = useState<BusinessList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 60000);
    setLoading(true);
    setError(null);
    fetchBusinesses(process.env.EXPO_PUBLIC_RESTAURANT_API_URL ?? '', controller.signal)
      .then(result => { if (active) setBusinesses(result); })
      .catch(() => { if (active) setError('Could not refresh business details. Please try again.'); })
      .finally(() => { clearTimeout(timeout); if (active) setLoading(false); });
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [refresh]);

  const { ref: headerRef, onLayout: headerLayout } = useTourTarget('discover-header');

  const filtered = useMemo(() => {
    return (businesses?.restaurants ?? []).filter(business => data.gardens.some(g => g.id === business.id)).map(business => ({
      ...business,
      categories: business.curated.categories.map(c => categoryLabels[c]).join(' · '),
      price: business.curated.priceTier ? '$'.repeat(business.curated.priceTier) : '',
    })).filter(garden => {
      const matchesChip = activeChip === 'All' || garden.curated.categories.some(c => c === chipToCategory[activeChip]);
      const q = query.toLowerCase().trim();
      return matchesChip && (!q || `${garden.name} ${garden.categories} ${garden.address.formatted ?? ''}`.toLowerCase().includes(q));
    });
  }, [query, activeChip, data.gardens, businesses]);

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
        <AppText style={styles.kicker}>Explore Palo Alto gardens</AppText>
        <AppText style={styles.pageTitle}>Discover</AppText>

        {/* Search bar */}
        <View style={styles.searchBar}>
          <SearchIcon color={colors.text.tertiary} size={18} />
          <AppTextInput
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
          {CHIPS.map(chip => <Chip onBrand key={chip} label={chip} selected={activeChip === chip} onPress={() => setActiveChip(chip)} />)}
        </ScrollView>
      </View>

      {/* White content wrapper */}
      <View style={styles.contentWrapper}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 110 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={() => setRefresh(n => n + 1)} />}
          keyboardShouldPersistTaps="handled"
        >
          {loading && !businesses && <View style={styles.emptyState}><ActivityIndicator accessibilityLabel="Loading business details" /><AppText>Loading business details…</AppText></View>}
          {error && <View accessibilityRole="alert"><AppText>{error}</AppText>
            <Pressable accessibilityRole="button" disabled={loading} onPress={() => setRefresh(n => n + 1)} style={styles.clearBtn}><AppText style={styles.clearBtnText}>Try again</AppText></Pressable>
          </View>}
          {/* Search results count */}
          {isSearching && filtered.length > 0 && (
            <AppText style={styles.resultsCount}>
              {filtered.length} result{filtered.length !== 1 ? "s" : ""}
            </AppText>
          )}

          {/* Empty state */}
          {!loading && !error && filtered.length === 0 && (
            <View style={styles.emptyState}>
              <SvgXml xml={plantSvg.sprout} width={64} height={80} pointerEvents="none" />
              <AppText style={styles.emptyTitle}>No gardens match "{query}"</AppText>
              <AppText style={styles.emptyBody}>Try a different search or browse all gardens.</AppText>
              <Pressable
                onPress={() => { setQuery(""); setActiveChip("All"); }}
                style={styles.clearBtn}
                accessibilityRole="button"
              >
                <AppText style={styles.clearBtnText}>Clear search</AppText>
              </Pressable>
            </View>
          )}

          {/* Featured garden — only when not searching */}
          {!isSearching && featured && (
            <>
              <View style={styles.sectionHeader}>
                <AppText style={styles.sectionTitle}>Featured garden</AppText>
              </View>
              <Pressable
                onPress={() => goToGarden(featured.id)}
                style={({ pressed }) => [styles.featuredCard, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`Open ${featured.name}`}
              >
                <Photo source={gardenImages[featured.id]} style={styles.featuredPhoto} />
                <View style={styles.featuredBody}>
                  <View style={styles.featuredRow}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <AppText style={styles.gardenName} numberOfLines={1} ellipsizeMode="tail">{featured.name}</AppText>
                      <AppText style={styles.gardenMeta}>
                        {featured.categories}
                        {featured.price ? ` · ${featured.price}` : ""}
                        {` · ${(featured.distanceMeters / 1609.344).toFixed(1)} mi`}
                      </AppText>
                    </View>
                    <GardenMembershipButton gardenId={featured.id} />
                  </View>
                </View>
              </Pressable>
            </>
          )}

          {/* Local gardens / Results list */}
          {listGardens.length > 0 && (
            <View style={styles.listCard}>
              {!isSearching && (
                <View style={[styles.sectionHeader, styles.listHeader]}>
                  <AppText style={styles.sectionTitle}>Local gardens</AppText>
                  <AppText style={styles.sectionSub}>From Stanford</AppText>
                </View>
              )}
                {listGardens.map((garden, i) => (
                  <View key={garden.id}>
                    {i > 0 && <View style={styles.separator} />}
                    <Pressable
                      onPress={() => goToGarden(garden.id)}
                      style={({ pressed }) => [styles.listRow, pressed && styles.pressed]}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${garden.name}`}
                    >
                      <Photo source={gardenImages[garden.id]} style={styles.listPhoto} />
                      <View style={styles.listBody}>
                        <AppText style={styles.gardenName} numberOfLines={1} ellipsizeMode="tail">{garden.name}</AppText>
                        <AppText style={styles.gardenMeta} numberOfLines={1}>
                          {garden.categories}
                          {garden.price ? ` · ${garden.price}` : ""}
                        {` · ${(garden.distanceMeters / 1609.344).toFixed(1)} mi`}
                        </AppText>
                      </View>
                      <GardenMembershipButton gardenId={garden.id} />
                    </Pressable>
                  </View>
                ))}
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minWidth: 0, backgroundColor: colors.brand.forest },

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
    borderRadius: radius.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1, minWidth: 0,
    ...typography.body,
    color: colors.text.primary,
    padding: 0,
  },

  // Chips
  chips: { gap: 8 },

  // White content wrapper
  contentWrapper: {
    flex: 1, minWidth: 0,
    backgroundColor: colors.bg.page,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    marginTop: -4,
    overflow: "hidden",
  },
  scroll: { flex: 1, minWidth: 0 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, gap: 10 },

  // Section headers
  sectionHeader: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  sectionTitle: { ...typography.heading, color: colors.text.primary },
  sectionSub: { ...typography.small, color: colors.text.secondary },

  resultsCount: { ...typography.small, color: colors.text.secondary },

  // Featured card
  featuredCard: { backgroundColor: colors.bg.card, borderRadius: radius.card, overflow: "hidden" },
  featuredPhoto: { width: "100%", aspectRatio: metrics.featuredPhotoAspectRatio },
  featuredBody: { padding: 14 },
  featuredRow: { flexDirection: "row", alignItems: "center", gap: 12 },

  // List card
  listCard: { backgroundColor: colors.bg.card, borderRadius: radius.card, overflow: "hidden" },
  listHeader: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.xs },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginHorizontal: 16 },
  listRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  listPhoto: { width: metrics.listPhoto, height: metrics.listPhoto, borderRadius: radius.inner },
  listBody: { flex: 1, minWidth: 0 },

  // Garden text
  gardenName: { ...typography.bodyStrong, color: colors.text.primary },
  gardenMeta: { ...typography.small, color: colors.text.secondary, marginTop: 2 },

  // Join button

  // Empty state
  emptyState: { alignItems: "center", paddingVertical: 48, gap: 12 },
  emptyTitle: { ...typography.bodyStrong, color: colors.text.primary, textAlign: "center" },
  emptyBody: { ...typography.small, color: colors.text.secondary, textAlign: "center" },
  clearBtn: {
    marginTop: 4,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: radius.inner,
    backgroundColor: colors.brand.forest,
  },
  clearBtnText: { ...typography.smallStrong, color: colors.text.onBrand },

  pressed: { opacity: 0.65 },
});
