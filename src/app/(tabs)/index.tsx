import { useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { gardenImages } from "../../data/gardenImages";
import { BellIcon } from "../../components/TabIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";

import { useHomeData, joinedGardens, homeFeed, gardenSummary, homeActions } from "../../data/homeGardens";
import { PlantCard, openPlant } from "../../components/PlantCard";

function Chevron() {
  return <Image source={require("../../../assets/icons/chevron.png")} style={styles.chevron} />;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const [panel, setPanel] = useState<string | null>(null);
  const data = useHomeData();
  const gardens = joinedGardens(data);
  return <View style={styles.screen}>
    {pathname === "/" && <StatusBar style="light" />}
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 110 }]}>
      <View style={[styles.band, { height: insets.top + 164 }]} />
      <View style={styles.topRow}>
        <Text style={styles.kicker}>What's blooming?</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="View activity" onPress={() => setPanel("Activity")}
          style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
          <BellIcon color={colors.text.onBrand} size={22} />
          {data.activity.some(item => !item.read) && <View style={styles.dot} />}
        </Pressable>
      </View>
      <Text accessibilityRole="header" style={styles.title}>Home</Text>
      <View style={styles.gardensCard}>
        <View style={styles.cardHeader}>
          <Text accessibilityRole="header" style={styles.heading}>Your gardens</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push("/gardens")} hitSlop={10} style={styles.seeAll}>
            <Text style={styles.smallStrong}>See all</Text><Chevron />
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
      {gardens.length === 0 && <Pressable onPress={() => router.push("/gardens")} style={styles.card}><Text style={styles.body}>Join a garden to see its updates.</Text></Pressable>}
      {homeFeed(data).map(plant => <PlantCard key={plant.id} plant={plant} />)}
      {gardens.length > 0 && homeFeed(data).length === 0 && <Text style={styles.small}>No conversations in your gardens yet.</Text>}
    </ScrollView>
    <Modal visible={panel !== null} transparent animationType="slide" onRequestClose={() => setPanel(null)}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close panel" onPress={() => setPanel(null)} />
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.sourceRow}><Text style={[styles.question, styles.flex]}>{panel}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={() => setPanel(null)}><Image source={require("../../../assets/icons/close.png")} style={styles.icon} /></Pressable>
          </View>
          <Pressable accessibilityRole="button" onPress={() => homeActions.markRead()}><Text style={styles.heading}>Mark all as read</Text></Pressable>
          <ScrollView contentContainerStyle={styles.options}>
            {data.activity.map(item => <Pressable key={item.id} accessibilityRole="link" style={styles.option}
              onPress={() => { homeActions.markRead(item.id); setPanel(null); const plant = data.plants.find(p => p.id === item.plantId); if (plant) openPlant(plant); }}>
              <View style={styles.flex}><Text style={styles.body}>{item.read ? "" : "● "}{item.text}</Text><Text style={styles.small}>{new Date(item.createdAt).toLocaleDateString()}</Text></View>
            </Pressable>)}
            {data.activity.length === 0 && <Text style={styles.small}>You're all caught up.</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg.page },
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
  question: { ...typography.title, color: colors.text.primary },
  sourceRow: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 24 },
  thumbnail: { width: 24, height: 24, borderRadius: 8, backgroundColor: colors.bg.inset },
  chevron: { width: 18, height: 18, resizeMode: "contain" },
  flex: { flex: 1 },
  options: { gap: 8 },
  option: { minHeight: 46, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 8, backgroundColor: colors.bg.inset, flexDirection: "row", alignItems: "center", gap: 8 },
  selected: { backgroundColor: colors.state.positiveBg },
  pressed: { opacity: 0.65 },
  reply: { backgroundColor: colors.bg.inset, padding: 12, borderRadius: 10, flexDirection: "row", gap: 10 },
  avatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.state.positiveBg, alignItems: "center", justifyContent: "center" },
  initials: { ...typography.caption, color: colors.state.positive },
  author: { ...typography.smallStrong, color: colors.text.primary, marginBottom: 2 },
  stats: { flexDirection: "row", gap: 14 },
  stat: { flexDirection: "row", alignItems: "center", gap: 5 },
  statIcon: { width: 15, height: 15, resizeMode: "contain", tintColor: colors.text.secondary },
  modalBackdrop: { flex: 1, backgroundColor: colors.overlay.scrim, justifyContent: "flex-end" },
  sheet: { maxHeight: "80%", backgroundColor: colors.bg.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 16 },
});
