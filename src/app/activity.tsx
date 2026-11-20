import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, router } from "expo-router";
import { BlurView } from "expo-blur";
import { SvgXml } from "react-native-svg";
import { useHomeData, homeActions, homeGardens } from "../data/homeGardens";
import { plantSvg } from "../data/plantSvg";
import { openPlant } from "../components/PlantCard";
import { BackChevronIcon } from "../components/TabIcon";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

function GlassBtn({ onPress, children }: { onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" style={styles.glassBtn}>
      <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.glass.fill }]} />
      {children}
    </Pressable>
  );
}

function ActivityIcon({ plantId }: { plantId: string }) {
  // Show relevant plant SVG for each activity
  return (
    <View style={styles.iconBox}>
      <SvgXml xml={plantSvg.sprout} width={28} height={34} pointerEvents="none" />
    </View>
  );
}

function daysAgo(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

function relTime(iso: string): string {
  const d = daysAgo(iso);
  if (d === 0) return "Today";
  if (d === 1) return "1d";
  return `${d}d`;
}

export default function ActivityScreen() {
  const insets = useSafeAreaInsets();
  const data = useHomeData();

  const today = data.activity.filter(a => daysAgo(a.createdAt) === 0);
  const thisWeek = data.activity.filter(a => { const d = daysAgo(a.createdAt); return d >= 1 && d <= 7; });
  const older = data.activity.filter(a => daysAgo(a.createdAt) > 7);

  const handleRow = (item: typeof data.activity[0]) => {
    homeActions.markRead(item.id);
    const plant = data.plants.find(p => p.id === item.plantId);
    if (plant) openPlant(plant);
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.screen, { backgroundColor: colors.brand.forest }]}>

        {/* Dark green header */}
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <GlassBtn onPress={() => router.back()}>
            <BackChevronIcon color={colors.text.onBrand} size={20} />
          </GlassBtn>
          <Text style={styles.pageTitle}>Activity</Text>
        </View>

        {/* White content */}
        <View style={styles.contentWrapper}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
            showsVerticalScrollIndicator={false}
          >
            {data.activity.length === 0 && (
              <View style={styles.card}>
                <Text style={styles.empty}>You're all caught up.</Text>
              </View>
            )}

            {today.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.sectionLabel}>Today</Text>
                {today.map((item, i) => (
                  <View key={item.id}>
                    {i > 0 && <View style={styles.separator} />}
                    <Pressable
                      onPress={() => handleRow(item)}
                      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                      accessibilityRole="button"
                    >
                      <ActivityIcon plantId={item.plantId} />
                      <View style={styles.rowBody}>
                        <Text style={styles.rowText}>{item.text}</Text>
                        <Text style={styles.rowTime}>{relTime(item.createdAt)}</Text>
                      </View>
                      {!item.read && <View style={styles.unreadDot} />}
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {thisWeek.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.sectionLabel}>This week</Text>
                {thisWeek.map((item, i) => (
                  <View key={item.id}>
                    {i > 0 && <View style={styles.separator} />}
                    <Pressable
                      onPress={() => handleRow(item)}
                      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                      accessibilityRole="button"
                    >
                      <ActivityIcon plantId={item.plantId} />
                      <View style={styles.rowBody}>
                        <Text style={styles.rowText}>{item.text}</Text>
                        <Text style={styles.rowTime}>{relTime(item.createdAt)}</Text>
                      </View>
                      {!item.read && <View style={styles.unreadDot} />}
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {older.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.sectionLabel}>Earlier</Text>
                {older.map((item, i) => (
                  <View key={item.id}>
                    {i > 0 && <View style={styles.separator} />}
                    <Pressable
                      onPress={() => handleRow(item)}
                      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                      accessibilityRole="button"
                    >
                      <ActivityIcon plantId={item.plantId} />
                      <View style={styles.rowBody}>
                        <Text style={styles.rowText}>{item.text}</Text>
                        <Text style={styles.rowTime}>{relTime(item.createdAt)}</Text>
                      </View>
                      {!item.read && <View style={styles.unreadDot} />}
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {data.activity.some(a => !a.read) && (
              <Pressable
                onPress={() => homeActions.markRead()}
                style={styles.markAllBtn}
                accessibilityRole="button"
              >
                <Text style={styles.markAllLabel}>Mark all as read</Text>
              </Pressable>
            )}
          </ScrollView>
        </View>

      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },

  // Dark green header
  header: {
    backgroundColor: colors.brand.forest,
    paddingHorizontal: 20,
    paddingBottom: 48,
    gap: 12,
  },
  glassBtn: {
    width: 38, height: 38, borderRadius: 19, overflow: "hidden",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18, shadowRadius: 6, elevation: 4,
  },
  pageTitle: { ...typography.display, color: colors.text.onBrand },

  // White content wrapper
  contentWrapper: {
    flex: 1,
    backgroundColor: colors.bg.page,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
    overflow: "hidden",
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, gap: 10 },

  // Cards
  card: { backgroundColor: colors.bg.card, borderRadius: 16, padding: 16, gap: 4 },
  sectionLabel: { ...typography.heading, color: colors.text.primary, marginBottom: 4 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginVertical: 2 },
  empty: { ...typography.body, color: colors.text.secondary },

  // Activity rows
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 10 },
  pressed: { opacity: 0.65 },
  iconBox: {
    width: 44, height: 44, borderRadius: 10,
    backgroundColor: colors.bg.inset,
    alignItems: "center", justifyContent: "center",
    flexShrink: 0,
  },
  rowBody: { flex: 1, gap: 4 },
  rowText: { ...typography.body, color: colors.text.primary, lineHeight: 22 },
  rowTime: { ...typography.small, color: colors.text.tertiary },
  unreadDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: colors.state.alert,
    marginTop: 6, flexShrink: 0,
  },

  // Mark all read
  markAllBtn: { alignItems: "center", paddingVertical: 12 },
  markAllLabel: { ...typography.smallStrong, color: colors.text.secondary },
});
