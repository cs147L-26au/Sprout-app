import { Card } from "../../components/Card";
import { Photo } from "../../components/Photo";
import { AppText } from "../../components/AppText";
import { colors, typography, metrics, radius, space } from "../../theme";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { gardenImages } from "../../data/gardenImages";
import { BellIcon, ChevronRightIcon } from "../../components/TabIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SvgXml } from "react-native-svg";

import { useHomeData, joinedGardens, homeFeed, gardenSummary } from "../../data/homeGardens";
import { plantSvg, flowerSvg, gardenBloomSvg } from "../../data/plantSvg";
import { PlantCard } from "../../components/PlantCard";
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
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, { paddingTop: insets.top + 4, paddingBottom: insets.bottom + metrics.tabBarHeight + space.xl + space.md }]}>
      <View style={[styles.band, { height: insets.top + 164 }]} />
      <View style={styles.headerWrapper}>
        <View style={styles.topRow}>
          <AppText style={styles.kicker}>What's blooming?</AppText>
          <Pressable accessibilityRole="button" accessibilityLabel="View activity" onPress={() => router.push("/activity")}
            style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
            <BellIcon color={colors.text.onBrand} size={22} />
            {badgeEnabled && data.activity.some(item => !item.read) && <View style={styles.dot} />}
          </Pressable>
        </View>
        <AppText accessibilityRole="header" style={styles.title}>Home</AppText>
        <View pointerEvents="none" style={styles.headerPlants}>
          <SvgXml xml={plantSvg.sprout} width={26} height={32} />
          <SvgXml xml={plantSvg.budding} width={26} height={32} />
          <SvgXml xml={flowerSvg} width={26} height={32} />
        </View>
      </View>
      <Card
        ref={gardensCardRef}
        onLayout={gardensCardLayout}
        style={styles.gardensCard}
      >
        <View style={styles.cardHeader}>
          <AppText accessibilityRole="header" style={styles.heading}>Your gardens</AppText>
          <Pressable accessibilityRole="button" onPress={() => router.push("/gardens")} hitSlop={10} style={styles.seeAll}>
            <AppText style={styles.smallStrong}>See all</AppText><ChevronRightIcon color={colors.text.secondary} size={16} />
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.gardenList}>
          {gardens.map(garden => <Pressable key={garden.id} accessibilityRole="button"
            accessibilityLabel={`Open ${garden.name}`} onPress={() => router.push({ pathname: "/garden/[gardenId]", params: { gardenId: garden.id } })}
            style={({ pressed }) => [styles.garden, pressed && styles.pressed]}>
            <Photo source={gardenImages[garden.id]} style={styles.gardenPhoto} />
            <AppText style={styles.gardenName} numberOfLines={1} ellipsizeMode="tail">{garden.name}</AppText>
            <View style={styles.gardenBottom}>
              <View style={styles.gardenMeta}>
                <AppText style={styles.small} numberOfLines={1}>{gardenSummary(data, garden.id).update}</AppText>
                <AppText style={styles.small} numberOfLines={1}>{gardenSummary(data, garden.id).blooms}</AppText>
              </View>
              <SvgXml xml={gardenBloomSvg(data, garden.id)} width={26} height={32} pointerEvents="none" />
            </View>
          </Pressable>)}
        </ScrollView>
      </Card>
      {gardens.length === 0 && <Pressable ref={firstPlantRef} onLayout={firstPlantLayout} accessibilityRole="button" onPress={() => router.push("/discover")} style={styles.card}><AppText style={styles.body}>Join a garden to see its updates.</AppText></Pressable>}
      {feed.length > 0 && <AppText accessibilityRole="header" style={styles.sectionHeading}>What's happening</AppText>}
      {feed.map((plant, i) => (
        <View
          key={plant.id}
          ref={i === 0 ? firstPlantRef : undefined}
          onLayout={i === 0 ? firstPlantLayout : undefined}
        >
          <PlantCard plant={plant} />
        </View>
      ))}
      {gardens.length > 0 && feed.length === 0 && <AppText style={styles.small}>No conversations in your gardens yet.</AppText>}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, minWidth: 0, backgroundColor: colors.brand.forest },
  scroll: { flex: 1, minWidth: 0, backgroundColor: colors.bg.page },
  content: { paddingHorizontal: 20, gap: 14 },
  band: { position: "absolute", top: 0, left: 0, right: 0, backgroundColor: colors.brand.forest },
  topRow: { height: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerWrapper: { gap: 14 },
  headerPlants: { position: "absolute", right: 0, bottom: -metrics.cardGap, flexDirection: "row", alignItems: "flex-end", gap: 2 },
  kicker: { ...typography.small, color: colors.text.onBrand },
  title: { ...typography.display, color: colors.text.onBrand },
  bell: { width: 40, height: 40, borderRadius: radius.full, backgroundColor: colors.glass.fill, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", right: 9, top: 8, width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.state.alert },
  icon: { width: 22, height: 22, resizeMode: "contain" },
  card: { backgroundColor: colors.bg.card, padding: 16, borderRadius: radius.card, gap: 12 },
  gardensCard: { paddingHorizontal: 0, overflow: "hidden" },
  cardHeader: { gap: space.sm, paddingHorizontal: space.lg, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heading: { flex: 1, minWidth: 0, ...typography.heading, color: colors.text.accent },
  seeAll: { flexDirection: "row", alignItems: "center", gap: 2 },
  gardenList: { paddingHorizontal: 16, gap: 10, paddingBottom: 4 },
  garden: { width: metrics.gardenTileWidth, minWidth: 0 },
  gardenPhoto: { aspectRatio: metrics.gardenPhotoAspectRatio, borderRadius: radius.inner, marginBottom: 10, width: "100%" },
  gardenName: { ...typography.bodyStrong, color: colors.text.primary },
  gardenBottom: { flexDirection: "row", alignItems: "flex-end", gap: space.xs },
  gardenMeta: { flex: 1, minWidth: 0, gap: 2 },
  small: { ...typography.small, color: colors.text.secondary },
  smallStrong: { ...typography.smallStrong, color: colors.text.secondary },
  body: { ...typography.body, color: colors.text.primary },
  flex: { flex: 1, minWidth: 0 },
  sectionHeading: { ...typography.heading, color: colors.text.primary, marginTop: space.sm },
  pressed: { opacity: 0.65 },
});
