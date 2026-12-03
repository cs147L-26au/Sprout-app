import { AppText } from "../components/AppText";
import { colors, typography, radius } from "../theme";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, router } from "expo-router";
import { SvgXml } from "react-native-svg";
import { useHomeData, homeActions } from "../data/homeGardens";
import { plantSvg } from "../data/plantSvg";
import { openPlant } from "../components/PlantCard";
import { BackButton } from "../components/BackButton";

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
          <BackButton onPress={() => router.back()} />
          <AppText style={styles.pageTitle}>Activity</AppText>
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
                <AppText style={styles.empty}>You're all caught up.</AppText>
              </View>
            )}

            {today.length > 0 && (
              <View style={styles.card}>
                <AppText style={styles.sectionLabel}>Today</AppText>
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
                        <AppText style={styles.rowText}>{item.text}</AppText>
                        <AppText style={styles.rowTime}>{relTime(item.createdAt)}</AppText>
                      </View>
                      {!item.read && <View style={styles.unreadDot} />}
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {thisWeek.length > 0 && (
              <View style={styles.card}>
                <AppText style={styles.sectionLabel}>This week</AppText>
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
                        <AppText style={styles.rowText}>{item.text}</AppText>
                        <AppText style={styles.rowTime}>{relTime(item.createdAt)}</AppText>
                      </View>
                      {!item.read && <View style={styles.unreadDot} />}
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            {older.length > 0 && (
              <View style={styles.card}>
                <AppText style={styles.sectionLabel}>Earlier</AppText>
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
                        <AppText style={styles.rowText}>{item.text}</AppText>
                        <AppText style={styles.rowTime}>{relTime(item.createdAt)}</AppText>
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
                <AppText style={styles.markAllLabel}>Mark all as read</AppText>
              </Pressable>
            )}
          </ScrollView>
        </View>

      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minWidth: 0 },

  // Dark green header
  header: {
    backgroundColor: colors.brand.forest,
    paddingHorizontal: 20,
    paddingBottom: 48,
    gap: 12,
  },
  pageTitle: { ...typography.display, color: colors.text.onBrand },

  // White content wrapper
  contentWrapper: {
    flex: 1, minWidth: 0,
    backgroundColor: colors.bg.page,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    marginTop: -24,
    overflow: "hidden",
  },
  scroll: { flex: 1, minWidth: 0 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, gap: 10 },

  // Cards
  card: { backgroundColor: colors.bg.card, borderRadius: radius.card, padding: 16, gap: 4 },
  sectionLabel: { ...typography.heading, color: colors.text.primary, marginBottom: 4 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator, marginVertical: 2 },
  empty: { ...typography.body, color: colors.text.secondary },

  // Activity rows
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 10 },
  pressed: { opacity: 0.65 },
  iconBox: {
    width: 44, height: 44, borderRadius: radius.inner,
    backgroundColor: colors.bg.inset,
    alignItems: "center", justifyContent: "center",
    flexShrink: 0,
  },
  rowBody: { flex: 1, minWidth: 0, gap: 4 },
  rowText: { ...typography.body, color: colors.text.primary, lineHeight: typography.heading.lineHeight },
  rowTime: { ...typography.small, color: colors.text.tertiary },
  unreadDot: {
    width: 8, height: 8, borderRadius: radius.full,
    backgroundColor: colors.state.alert,
    marginTop: 6, flexShrink: 0,
  },

  // Mark all read
  markAllBtn: { alignItems: "center", paddingVertical: 12 },
  markAllLabel: { ...typography.smallStrong, color: colors.text.secondary },
});
