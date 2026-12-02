import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CloseIcon } from "../../components/TabIcon";
import { gardenImages } from "../../data/gardenImages";
import { BellIcon, ChevronRightIcon } from "../../components/TabIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";

import { useHomeData, joinedGardens, homeFeed, gardenSummary, homeActions } from "../../data/homeGardens";
import { PlantCard, openPlant } from "../../components/PlantCard";
import { useTourTarget } from "../../tour/useTourTarget";
import { useActivityBadge } from "../../hooks/usePreferences";


export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const data = useHomeData();
  const gardens = joinedGardens(data);

  // Tour targets — purely additive, no visual or behavioral impact.
  const { ref: gardensCardRef, onLayout: gardensCardLayout } = useTourTarget('home-gardens-card');
  const { ref: firstPlantRef, onLayout: firstPlantLayout } = useTourTarget('home-first-plant');
  const { enabled: badgeEnabled } = useActivityBadge();

  const feed = homeFeed(data);

  return <View style={styles.screen}>
    {pathname === "/" && <StatusBar style="light" />}
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 110 }]}>
      <View style={[styles.band, { height: insets.top + 164 }]} />
      <View style={styles.topRow}>
        <Text style={styles.kicker}>What's blooming?</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="View activity" onPress={() => router.push("/activity")}
          style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
          <BellIcon color={colors.text.onBrand} size={22} />
          {badgeEnabled && data.activity.some(item => !item.read) && <View style={styles.dot} />}
        </Pressable>
      </View>
      <Text accessibilityRole="header" style={styles.title}>Home</Text>
      <View
        ref={gardensCardRef}
        onLayout={gardensCardLayout}
        style={styles.gardensCard}
      >
        <View style={styles.cardHeader}>
          <Text accessibilityRole="header" style={styles.heading}>Your gardens</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push("/gardens")} hitSlop={10} style={styles.seeAll}>
            <Text style={styles.smallStrong}>See all</Text><ChevronRightIcon color={colors.text.secondary} size={16} />
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.gardenList}>
          {gardens.map(garden => <Pressable key={garden.id} accessibilityRole="button"
            accessibilityLabel={`Open ${garden.name}`} onPress={() => router.push({ pathname: "/garden/[gardenId]", params: { gardenId: garden.id } })}
            style={({ pressed }) => [styles.garden, pressed && styles.pressed]}>
            {gardenImages[garden.id]
              ? <Image source={gardenImages[garden.id]} style={styles.gardenPhoto} />
              : <View style={styles.photoPlaceholder} />}
            <Text style={styles.gardenName}>{garden.name}</Text>
            <Text style={styles.small}>{gardenSummary(data, garden.id).update}</Text>
            <Text style={styles.small}>{gardenSummary(data, garden.id).blooms}</Text>
          </Pressable>)}
        </ScrollView>
      </View>
      {gardens.length === 0 && <Pressable onPress={() => router.push("/discover")} style={styles.card}><Text style={styles.body}>Join a garden to see its updates.</Text></Pressable>}
      {feed.map((plant, i) => (
        <View
          key={plant.id}
          ref={i === 0 ? firstPlantRef : undefined}
          onLayout={i === 0 ? firstPlantLayout : undefined}
        >
          <PlantCard plant={plant} />
        </View>
      ))}
      {gardens.length > 0 && feed.length === 0 && <Text style={styles.small}>No conversations in your gardens yet.</Text>}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.brand.forest },
  scroll: { flex: 1, backgroundColor: colors.bg.page },
  content: { paddingHorizontal: 20, gap: 14 },
  band: { position: "absolute", top: 0, left: 0, right: 0, backgroundColor: colors.brand.forest },
  topRow: { height: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  kicker: { ...typography.small, color: colors.text.onBrand },
  title: { ...typography.display, color: colors.text.onBrand },
  bell: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.glass.fill, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", right: 9, top: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.state.alert },
  icon: { width: 22, height: 22, resizeMode: "contain" },
  card: { backgroundColor: colors.bg.card, padding: 16, borderRadius: 12, gap: 12 },
  gardensCard: { backgroundColor: colors.bg.card, paddingVertical: 16, borderRadius: 12, gap: 12, overflow: "hidden" },
  cardHeader: { paddingHorizontal: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heading: { ...typography.heading, color: colors.text.accent },
  seeAll: { flexDirection: "row", alignItems: "center", gap: 2 },
  gardenList: { paddingHorizontal: 16, gap: 10, paddingBottom: 4 },
  garden: { width: 150 },
  photoPlaceholder: { height: 112, borderRadius: 12, backgroundColor: colors.bg.inset, marginBottom: 10 },
  gardenPhoto: { height: 112, borderRadius: 12, marginBottom: 10, width: "100%" },
  gardenName: { ...typography.bodyStrong, color: colors.text.primary },
  small: { ...typography.small, color: colors.text.secondary },
  smallStrong: { ...typography.smallStrong, color: colors.text.secondary },
  body: { ...typography.body, color: colors.text.primary },
  flex: { flex: 1 },
  pressed: { opacity: 0.65 },
});
