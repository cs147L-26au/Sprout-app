import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, router } from "expo-router";
import { BlurView } from "expo-blur";
import { BackChevronIcon, ChevronDownIcon } from "../../components/TabIcon";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
import { homeActions, useHomeData } from "../../data/homeGardens";
import { NavigationCard } from "../../components/NavigationCard";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";
import { SeedRow } from "../../components/SeedRow";
import { SuggestSheet } from "../../components/SuggestSheet";
import { SeedSentAlert } from "../../components/SeedSentAlert";

function GlassBtn({ onPress, children }: { onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" style={styles.glassBtn}>
      <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.glass.fill }]} />
      {children}
    </Pressable>
  );
}

export default function SeedTrayScreen() {
  const { gardenId, justSent } = useLocalSearchParams<{ gardenId: string; justSent?: string }>();
  const data = useHomeData();
  const insets = useSafeAreaInsets();
  const garden = data.gardens.find(g => g.id === gardenId);

  const [showSheet, setShowSheet] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [yourExpanded, setYourExpanded] = useState(false);
  const [allExpanded, setAllExpanded] = useState(false);
  const [sort, setSort] = useState<"top" | "new">("top");

  // Toast
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const [toastVisible, setToastVisible] = useState(false);

  const showToast = () => {
    setToastVisible(true);
    Animated.sequence([
      Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setToastVisible(false));
  };

  useEffect(() => {
    if (justSent === "1") showToast();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!garden) {
    return (
      <PlaceholderScreen title="Not found" description="This seed tray is not available.">
        <NavigationCard href="/" title="Go to Home" />
      </PlaceholderScreen>
    );
  }

  const currentUser = data.users.find(u => u.id === data.currentUserId);
  const displayName = currentUser
    ? `${currentUser.name.split(" ")[0]} ${currentUser.name.split(" ")[1]?.[0] ?? ""}.`
    : "You";

  const yourSeeds = data.seeds.filter(s => s.restaurantId === gardenId && s.authorId === data.currentUserId);
  const allSeeds = data.seeds.filter(s => s.restaurantId === gardenId);
  const sortedAll = [...allSeeds].sort((a, b) =>
    sort === "top"
      ? b.upvotes - a.upvotes
      : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const handleSend = async (text: string) => {
    if (!await homeActions.addSeed(gardenId, text)) return false;
    setShowSheet(false);
    setShowAlert(true);
    return true;
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.brand.forest }]}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Dark green header */}
      <View style={[styles.headerBand, { paddingTop: insets.top + 10 }]}>
        <GlassBtn onPress={() => router.back()}>
          <BackChevronIcon color={colors.text.onBrand} size={20} />
        </GlassBtn>
        <Text style={styles.gardenName}>{garden.name}</Text>
        <Text style={styles.sectionHeading}>Seed tray</Text>
        <Text style={styles.desc}>
          Ideas waiting for the owner. {garden.name} plants the ones it wants to try, and upvotes help it decide.
        </Text>
      </View>

      {/* White content area */}
      <View style={styles.contentWrapper}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 80 }]}
          keyboardShouldPersistTaps="handled"
        >

          {/* Card / Yours */}
          {yourSeeds.length > 0 && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Yours</Text>
              </View>
              {(yourExpanded ? yourSeeds : yourSeeds.slice(0, 3)).map((seed, i) => (
                <View key={seed.id}>
                  {i > 0 && <View style={styles.separator} />}
                  <SeedRow
                    seed={seed}
                    data={data}
                    onUpvote={() => homeActions.upvoteSeed(seed.id)}
                  />
                </View>
              ))}
              {yourSeeds.length > 3 && (
                <Pressable
                  onPress={() => setYourExpanded(e => !e)}
                  style={styles.toggleRow}
                  accessibilityRole="button"
                >
                  <Text style={styles.toggleLabel}>{yourExpanded ? "See less" : "See all"}</Text>
                  <ChevronDownIcon
                    color={colors.text.secondary}
                    size={14}
                  />
                </Pressable>
              )}
            </View>
          )}

          {/* Card / All */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>All</Text>
              <View style={styles.sortRow}>
                <Pressable
                  onPress={() => setSort("top")}
                  style={[styles.sortBtn, sort === "top" && styles.sortBtnActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sort === "top" }}
                >
                  <Text style={[styles.sortLabel, sort === "top" && styles.sortLabelActive]}>Top</Text>
                </Pressable>
                <Pressable
                  onPress={() => setSort("new")}
                  style={[styles.sortBtn, sort === "new" && styles.sortBtnActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sort === "new" }}
                >
                  <Text style={[styles.sortLabel, sort === "new" && styles.sortLabelActive]}>New</Text>
                </Pressable>
              </View>
            </View>
            {sortedAll.length === 0 && (
              <Text style={styles.empty}>No seeds yet. Be the first to suggest an idea.</Text>
            )}
            {(allExpanded ? sortedAll : sortedAll.slice(0, 6)).map((seed, i) => (
              <View key={seed.id}>
                {i > 0 && <View style={styles.separator} />}
                <SeedRow
                  seed={seed}
                  data={data}
                  onUpvote={() => homeActions.upvoteSeed(seed.id)}
                />
              </View>
            ))}
            {sortedAll.length > 6 && (
              <Pressable
                onPress={() => setAllExpanded(e => !e)}
                style={styles.toggleRow}
                accessibilityRole="button"
              >
                <Text style={styles.toggleLabel}>{allExpanded ? "See less" : "See all"}</Text>
                <ChevronDownIcon color={colors.text.secondary} size={14} />
              </Pressable>
            )}
          </View>
        </ScrollView>

        {/* Sticky composer */}
        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={styles.composerAvatar}>
            <Text style={styles.composerInitials}>{currentUser?.initials ?? "?"}</Text>
          </View>
          <Pressable
            onPress={() => setShowSheet(true)}
            style={styles.composerField}
            accessibilityRole="button"
            accessibilityLabel="Suggest an idea"
          >
            <Text style={styles.composerPlaceholder}>Suggest an idea…</Text>
          </Pressable>
        </View>
      </View>

      {/* Toast */}
      {toastVisible && (
        <Animated.View
          style={[styles.toast, { bottom: insets.bottom + 80, opacity: toastOpacity }]}
          pointerEvents="none"
        >
          <Text style={styles.toastIcon}>✓</Text>
          <Text style={styles.toastText}>Seed sent to {garden.name}</Text>
        </Animated.View>
      )}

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
          showToast();
        }}
        onDone={() => setShowAlert(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 20, gap: 16 },

  // Glass button
  glassBtn: {
    width: 38, height: 38, borderRadius: 19, overflow: "hidden",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18, shadowRadius: 6, elevation: 4,
  },

  // Dark green header
  headerBand: {
    backgroundColor: colors.brand.forest,
    paddingHorizontal: 20,
    paddingBottom: 48,
    gap: 4,
  },
  gardenName: { ...typography.small, color: colors.text.onBrandSecondary, marginTop: 10 },
  sectionHeading: { ...typography.display, color: colors.text.onBrand },
  desc: { ...typography.body, color: colors.text.onBrandSecondary, lineHeight: 22, marginTop: 2 },

  // White content wrapper
  contentWrapper: {
    flex: 1,
    backgroundColor: colors.bg.page,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
    overflow: "hidden",
  },

  // Cards
  card: { backgroundColor: colors.bg.card, borderRadius: 12, padding: 16, gap: 0 },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  cardTitle: { ...typography.heading, color: colors.text.accent },
  separator: { height: 1, backgroundColor: colors.separator, marginHorizontal: -4 },
  empty: { ...typography.body, color: colors.text.secondary, paddingVertical: 12 },

  // Sort toggle
  sortRow: { flexDirection: "row", gap: 4 },
  sortBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  sortBtnActive: { backgroundColor: colors.brand.forest },
  sortLabel: { ...typography.smallStrong, color: colors.text.secondary },
  sortLabelActive: { color: colors.text.onBrand },

  // See all / See less
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingTop: 10,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.separator,
  },
  toggleLabel: { ...typography.smallStrong, color: colors.text.secondary },

  // Composer
  composer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.separator,
    backgroundColor: colors.bg.card,
  },
  composerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.state.positiveBg,
    alignItems: "center",
    justifyContent: "center",
  },
  composerInitials: { ...typography.caption, color: colors.state.positive },
  composerField: {
    flex: 1,
    backgroundColor: colors.bg.inset,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  composerPlaceholder: { ...typography.body, color: colors.text.tertiary },

  // Toast
  toast: {
    position: "absolute",
    left: 20,
    right: 20,
    backgroundColor: colors.brand.forest,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  toastIcon: { ...typography.bodyStrong, color: colors.text.onBrand },
  toastText: { ...typography.smallStrong, color: colors.text.inverse, flex: 1 },
});
