import { AppText, AppTextInput } from "./AppText";
import { colors, typography, radius, iconSize, space } from "../theme";
import { WaterIcon, CommentIcon } from "./TabIcon";
import { useState } from "react";
import { Pressable, View, StyleSheet } from "react-native";
import { Photo } from "./Photo";
import { router } from "expo-router";
import { homeActions, personName, useHomeData, useHomeRequest, type Plant } from "../data/homeGardens";
import { gardenImages } from "../data/gardenImages";

export function openPlant(plant: Plant) {
  if (plant.kind === "poll") router.push({ pathname: "/poll/[pollId]", params: { pollId: plant.id } });
  else router.push({ pathname: "/discussion/[discussionId]", params: { discussionId: plant.id } });
}

export function PlantCard({ plant, detail = false }: { plant: Plant; detail?: boolean }) {
  const data = useHomeData();
  const { pending } = useHomeRequest();
  const [draft, setDraft] = useState("");
  const garden = data.gardens.find(g => g.id === plant.restaurantId);
  const selected = data.votes[plant.id];
  const watered = data.watered.includes(plant.id);
  const topReply = [...plant.replies].sort((a, b) => b.upvotes - a.upvotes)[0];
  const replies = detail ? plant.replies : topReply ? [topReply] : [];
  const total = plant.kind === "poll" ? plant.options.reduce((n, o) => n + o.votes, 0) : 0;
  return <View style={styles.card}>
    <Pressable accessibilityRole="link" onPress={() => detail ? router.push({ pathname: "/garden/[gardenId]", params: { gardenId: plant.restaurantId } }) : openPlant(plant)}>
      <View style={styles.row}>
        <Photo source={garden ? gardenImages[garden.id] : undefined} style={styles.thumb} />
        <AppText style={[styles.small, styles.flex]} numberOfLines={1} ellipsizeMode="tail">{garden?.name} · {plant.kind === "poll" ? "Poll" : "Discussion"}</AppText>
        <AppText style={styles.small}>›</AppText>
      </View>
    </Pressable>
    <Pressable disabled={detail} accessibilityRole="link" onPress={() => openPlant(plant)}><AppText style={styles.title}>{plant.title}</AppText></Pressable>
    {plant.kind === "poll" && <View style={styles.options} accessibilityRole="radiogroup">
      {plant.options.map(option => <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked: selected === option.id }}
        onPress={() => homeActions.vote(plant.id, option.id)} style={[styles.option, selected === option.id && styles.selected]}>
        <AppText style={[styles.body, styles.flex]}>{option.label}</AppText>
        {selected && <AppText style={styles.small}>{selected === option.id ? "✓ " : ""}{total ? Math.round(option.votes / total * 100) : 0}%</AppText>}
      </Pressable>)}
      {detail && selected && <AppText accessibilityLiveRegion="polite" style={styles.small}>{total} votes · Tap another option to change your vote</AppText>}
    </View>}
    {(detail || plant.kind === "discussion") && replies.map(item => <View key={item.id} style={styles.reply}>
      <View style={styles.avatar}><AppText style={styles.initials}>{data.users.find(u => u.id === item.authorId)?.initials ?? "?"}</AppText></View>
      <View style={styles.flex}><AppText style={styles.author}>{personName(data, item.authorId)}</AppText><AppText style={styles.body}>{item.text}</AppText></View>
    </View>)}
    <View style={styles.row}>
      {plant.kind === "discussion" && <Pressable accessibilityRole="button" accessibilityLabel={`${watered ? "Remove water" : "Water"}. ${plant.waters} waters`} accessibilityState={{ selected: watered }} disabled={plant.status === "implemented"} onPress={() => homeActions.water(plant.id)} style={[styles.action, styles.waterAction, watered && styles.selected]}>
        <WaterIcon color={watered ? colors.state.positive : colors.text.secondary} filled={watered} size={iconSize.row} />
        <AppText style={[styles.waterCount, watered && styles.waterCountActive]}>{plant.waters}</AppText>
      </Pressable>}
      <Pressable accessibilityRole="link" accessibilityLabel={`${plant.replies.length} replies`} onPress={() => !detail && openPlant(plant)} style={styles.action}>
        <CommentIcon color={colors.text.tertiary} size={iconSize.row} />
        <AppText style={styles.small}>{plant.replies.length}</AppText>
      </Pressable>
    </View>
    {detail && <View style={styles.options}>
      <AppTextInput accessibilityLabel="Write a reply" placeholder="Write a reply…" placeholderTextColor={colors.text.tertiary} editable={!pending} value={draft} onChangeText={setDraft} multiline maxLength={2000} style={[styles.option, styles.body]} />
      <Pressable accessibilityRole="button" disabled={pending || !draft.trim()} accessibilityState={{ disabled: !draft.trim() }}
        onPress={async () => { if (await homeActions.reply(plant.id, draft)) setDraft(""); }} style={[styles.option, !draft.trim() && { opacity: 0.5 }]}><AppText style={styles.author}>Post reply</AppText></Pressable>
    </View>}
  </View>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.bg.card, padding: 16, borderRadius: radius.card, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  thumb: { height: 24, width: 24, borderRadius: radius.inner, backgroundColor: colors.bg.inset },
  title: { ...typography.title, color: colors.text.primary },
  body: { ...typography.body, color: colors.text.primary },
  small: { ...typography.small, color: colors.text.secondary },
  author: { ...typography.smallStrong, color: colors.text.primary, marginBottom: 2 },
  flex: { flex: 1, minWidth: 0 }, options: { gap: 8 },
  option: { backgroundColor: colors.bg.inset, minHeight: 46, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.inner, flexDirection: "row", alignItems: "center", gap: 8 },
  selected: { backgroundColor: colors.state.positiveBg },
  reply: { backgroundColor: colors.bg.inset, borderRadius: radius.inner, padding: 12, flexDirection: "row", gap: 10 },
  avatar: { backgroundColor: colors.state.positiveBg, borderRadius: radius.card, width: 28, height: 28, alignItems: "center", justifyContent: "center" },
  initials: { ...typography.caption, color: colors.state.positive },
  action: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4, flexDirection: "row", alignItems: "center", gap: space.xs },
  waterAction: { backgroundColor: colors.bg.inset, borderRadius: radius.inner, paddingHorizontal: space.sm },
  waterCount: { ...typography.smallStrong, color: colors.text.secondary },
  waterCountActive: { color: colors.state.positive },
});
