import { useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Link, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";

import { homeGardens as gardens, sampleCoffeeGarden, sampleTeaGarden } from "../../data/homeGardens";

function Chevron() {
  return <Image source={require("../../../assets/icons/chevron.png")} style={styles.chevron} />;
}

function Source({ name, kind }: { name: string; kind: string }) {
  return <View style={styles.sourceRow}>
    <View style={styles.thumbnail} />
    <Text style={[styles.small, styles.flex]}>{name} · {kind}</Text>
    <Chevron />
  </View>;
}

function PollCard({ name, question, options }: { name: string; question: string; options: string[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  return <View style={styles.card}>
    <Source name={name} kind="Poll" />
    <Text accessibilityRole="header" style={styles.question}>{question}</Text>
    <View style={styles.options} accessibilityRole="radiogroup">
      {options.map(option => <Pressable key={option} accessibilityRole="radio"
        accessibilityState={{ checked: selected === option }} onPress={() => setSelected(option)}
        style={({ pressed }) => [styles.option, selected === option && styles.selected, pressed && styles.pressed]}>
        <Text style={[styles.body, styles.flex]}>{option}</Text>
        {selected === option && <Image source={require("../../../assets/icons/check.png")} style={styles.chevron} />}
      </Pressable>)}
    </View>
    {selected && <Text accessibilityLiveRegion="polite" style={styles.small}>Your vote: {selected}</Text>}
  </View>;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const [panel, setPanel] = useState<string | null>(null);
  const selectedGarden = gardens.find(garden => garden.id === panel);
  return <View style={styles.screen}>
    {pathname === "/" && <StatusBar style="light" />}
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 110 }]}>
      <View style={[styles.band, { height: insets.top + 164 }]} />
      <View style={styles.topRow}>
        <Text style={styles.kicker}>What's blooming?</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="View activity" onPress={() => setPanel("Activity")}
          style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
          <Image source={require("../../../assets/icons/bell.png")} style={styles.icon} />
          <View style={styles.dot} />
        </Pressable>
      </View>
      <Text accessibilityRole="header" style={styles.title}>Home</Text>
      <View style={styles.gardensCard}>
        <View style={styles.cardHeader}>
          <Text accessibilityRole="header" style={styles.heading}>Your gardens</Text>
          <Pressable accessibilityRole="button" onPress={() => setPanel("Your gardens")} hitSlop={10} style={styles.seeAll}>
            <Text style={styles.smallStrong}>See all</Text><Chevron />
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.gardenList}>
          {gardens.map(garden => <Pressable key={garden.id} accessibilityRole="button"
            accessibilityLabel={`Open ${garden.name}`} onPress={() => setPanel(garden.id)}
            style={({ pressed }) => [styles.garden, pressed && styles.pressed]}>
            <View style={styles.photoPlaceholder} />
            <Text style={styles.gardenName}>{garden.name}</Text>
            <Text style={styles.small}>{garden.categories}</Text>
            <Text style={styles.small}>{garden.price}</Text>
          </Pressable>)}
        </ScrollView>
      </View>
      {sampleCoffeeGarden && <PollCard name={sampleCoffeeGarden.name} question="What was your favorite item on our Halloween menu?"
        options={["Spooky sugar cookies", "Pumpkin spice latte", "Caramel apple cupcake"]} />}
      {sampleTeaGarden && <Pressable accessibilityRole="button" onPress={() => setPanel("Oat milk for every tea")}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
        <Source name={sampleTeaGarden.name} kind="Discussion" />
        <Text style={styles.question}>Oat milk for every tea</Text>
        <View style={styles.reply}>
          <View style={styles.avatar}><Text style={styles.initials}>KS</Text></View>
          <View style={styles.flex}>
            <Text style={styles.author}>Kelly S.</Text>
            <Text style={styles.body}>yes please, oat milk in the jasmine green would be so good</Text>
          </View>
        </View>
        <View style={styles.stats}>
          <View style={styles.stat}><Image source={require("../../../assets/icons/water.png")} style={styles.statIcon} /><Text style={styles.small}>3</Text></View>
          <View style={styles.stat}><Image source={require("../../../assets/icons/reply.png")} style={styles.statIcon} /><Text style={styles.small}>2</Text></View>
        </View>
      </Pressable>}
      {sampleTeaGarden && <PollCard name={sampleTeaGarden.name} question="Which new topping should we try?" options={["Cheese foam", "Taro balls", "Lychee jelly"]} />}
    </ScrollView>
    <Modal visible={panel !== null} transparent animationType="slide" onRequestClose={() => setPanel(null)}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close panel" onPress={() => setPanel(null)} />
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.sourceRow}><Text style={[styles.question, styles.flex]}>{selectedGarden?.name ?? panel}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={() => setPanel(null)}><Image source={require("../../../assets/icons/close.png")} style={styles.icon} /></Pressable>
          </View>
          {panel === "Your gardens" ? <ScrollView contentContainerStyle={styles.options}> {gardens.map(garden => <Pressable key={garden.id} style={styles.option} onPress={() => setPanel(garden.id)}><Text style={[styles.body, styles.flex]}>{garden.name}</Text><Chevron /></Pressable>)} </ScrollView> :
            selectedGarden ? <Link href={{ pathname: "/garden/[gardenId]", params: { gardenId: selectedGarden.id } }} onPress={() => setPanel(null)} style={styles.heading}>Open garden</Link> :
            <Text style={styles.small}>{panel === "Activity" ? "You're all caught up." : "This preview will be connected when the detail screens are ready."}</Text>}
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
