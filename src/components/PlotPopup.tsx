import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { homeActions, personName, useHomeData, type Plant } from "../data/homeGardens";
import { plantVisual } from "../data/plantSvg";
import { colors, iconSize, metrics, radius, space, typography } from "../theme";
import { WaterIcon } from "./TabIcon";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { FloatingPopup } from "./FloatingPopup";
import { Photo } from "./Photo";

const dateLabel = (date: string) => new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export function PlotPopup({ plantId, visible, onClose, onOpenPlant }: {
  plantId: string | null; visible: boolean; onClose: () => void; onOpenPlant: (plant: Plant) => void;
}) {
  const data = useHomeData();
  const [fullStory, setFullStory] = useState(false);
  const [watering, setWatering] = useState(false);
  const [optimisticWater, setOptimisticWater] = useState<boolean | null>(null);
  const plant = data.plants.find(p => p.id === plantId);
  const idea = data.ideas.find(i => i.id === plantId);
  const garden = data.gardens.find(g => g.id === plant?.restaurantId);
  useEffect(() => { if (visible) setFullStory(false); }, [plantId, visible]);
  if (!plant) return null;
  const bloomed = plant.kind === "discussion" && plant.status === "implemented";
  const watered = optimisticWater ?? data.watered.includes(plant.id);
  const count = plant.kind === "discussion" ? plant.waters + (optimisticWater === null ? 0 : optimisticWater ? 1 : -1) : 0;
  const author = idea ? personName(data, idea.authorId) : null;
  const stageDate = idea?.implementedAt ?? idea?.selectedAt;
  async function water() {
    if (!plant || watering) return;
    setWatering(true); setOptimisticWater(!watered);
    try { await homeActions.water(plant.id); }
    finally { setWatering(false); setOptimisticWater(null); }
  }

  return <FloatingPopup visible={visible} onClose={onClose}>
    <View style={styles.grabber} />
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <Photo source={plant.photoUrl ? { uri: plant.photoUrl } : undefined} style={styles.art}>
        <View style={plant.photoUrl ? styles.badge : undefined}>
          <SvgXml xml={plantVisual(plant)} width={metrics.spriteColumns * metrics.popupSpriteScale}
            height={metrics.spriteRows * metrics.popupSpriteScale} />
        </View>
      </Photo>
      <AppText accessibilityRole="header" style={styles.title}>{plant.title}</AppText>
      {!!author && <AppText style={styles.meta}>
        {bloomed ? "Bloomed" : "Planted"}{stageDate ? ` ${dateLabel(stageDate)}` : ""} · Suggested by {author}
      </AppText>}
      {!!plant.ownerStory && <View style={styles.note}>
        <AppText numberOfLines={fullStory ? undefined : metrics.storyPreviewLines} ellipsizeMode="tail">
          <AppText style={styles.strong}>{garden?.name}: </AppText>{plant.ownerStory}
        </AppText>
      </View>}
      {fullStory && idea && <View style={styles.story}>
        <AppText style={styles.heading}>How it grew</AppText>
        <AppText style={styles.meta}>Suggested {dateLabel(idea.createdAt)} by {author}</AppText>
        {idea.selectedAt && <AppText style={styles.meta}>Planted {dateLabel(idea.selectedAt)}</AppText>}
        {idea.implementedAt && <AppText style={styles.meta}>Bloomed {dateLabel(idea.implementedAt)}</AppText>}
        {plant.replies.map(reply => <View key={reply.id} style={styles.note}>
          <AppText style={styles.strong}>{personName(data, reply.authorId)}</AppText>
          <AppText>{reply.text}</AppText>
        </View>)}
      </View>}
      {bloomed ? <Button label={fullStory ? "Done" : "See the full story"}
        onPress={fullStory ? onClose : () => setFullStory(true)} /> : <View style={styles.actions}>
        {plant.kind === "discussion" && <Pressable accessibilityRole="button" accessibilityLabel={watered ? "Remove water" : "Water plant"}
          accessibilityState={{ selected: watered, disabled: watering }} disabled={watering} onPress={() => { void water(); }}
          style={[styles.water, watered && styles.watered]}>
          <WaterIcon color={colors.text.accent} size={iconSize.row} />
          <AppText style={styles.waterText}>{count}</AppText>
        </Pressable>}
        <Button style={styles.openButton} label={plant.kind === "poll" ? "Open poll" : "Open discussion"}
          onPress={() => { onClose(); onOpenPlant(plant); }} />
      </View>}
    </ScrollView>
  </FloatingPopup>;
}
const styles = StyleSheet.create({
  grabber: { alignSelf: "center", width: metrics.popupGrabberWidth, height: metrics.popupGrabberHeight,
    backgroundColor: colors.separator, borderRadius: radius.full },
  scroll: { flexShrink: 1 },
  content: { gap: space.md },
  art: { height: metrics.popupArtHeight, backgroundColor: colors.bg.inset, borderRadius: radius.inner,
    alignItems: "center", justifyContent: "flex-end", padding: space.lg, overflow: "hidden" },
  badge: { alignSelf: "flex-end", backgroundColor: colors.bg.inset, borderRadius: radius.inner, padding: space.sm },
  title: { ...typography.title, color: colors.text.primary },
  meta: { ...typography.small, color: colors.text.secondary },
  heading: { ...typography.heading, color: colors.text.accent },
  strong: { ...typography.bodyStrong },
  note: { backgroundColor: colors.bg.inset, borderRadius: radius.inner, padding: space.md, gap: space.xs },
  story: { gap: space.md },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  water: { minHeight: metrics.buttonHeight, justifyContent: "center", padding: space.sm, borderRadius: radius.inner, backgroundColor: colors.bg.inset,
    flexDirection: "row", alignItems: "center", gap: space.xs },
  watered: { backgroundColor: colors.state.positiveBg },
  waterText: { ...typography.smallStrong, color: colors.text.accent },
  openButton: { flex: 1, minWidth: 0 },
});
