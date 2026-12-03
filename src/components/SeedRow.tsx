import { AppText } from "./AppText";
import { colors, typography, radius } from "../theme";
import { Pressable, StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { plantSvg } from "../data/plantSvg";
import { UpvoteIcon } from "./TabIcon";
import { personName, type HomeState, type Seed } from "../data/homeGardens";

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return `${Math.floor(days / 7)}w`;
}

type Props = {
  seed: Seed;
  data: HomeState;
  onUpvote: () => void;
};

export function SeedRow({ seed, data, onUpvote }: Props) {
  const isOwn = seed.authorId === data.currentUserId;
  const voted = data.votedSeeds.includes(seed.id);
  const relTime = relativeTime(seed.createdAt);
  const metaText = isOwn && relTime === "Just now"
    ? "Just now · Sent to owner"
    : `${personName(data, seed.authorId)} · ${relTime}`;

  return (
    <View style={styles.row}>
      <View style={styles.tile}>
        <SvgXml xml={plantSvg.seed} width={28} height={34} />
      </View>
      <View style={styles.copy}>
        <AppText style={styles.text} numberOfLines={3}>{seed.text}</AppText>
        <View style={styles.metaRow}>
          {isOwn && <View style={styles.youTag}><AppText style={styles.youText}>You</AppText></View>}
          <AppText style={styles.meta}>{metaText}</AppText>
        </View>
      </View>
      <Pressable
        onPress={onUpvote}
        style={styles.upvote}
        accessibilityRole="button"
        accessibilityLabel={`Upvote. ${seed.upvotes} votes`}
        accessibilityState={{ selected: voted }}
      >
        <UpvoteIcon color={voted ? colors.state.positive : colors.text.secondary} filled={voted} size={18} />
        <AppText style={[styles.upvoteCount, voted && styles.upvoteCountActive]}>{seed.upvotes}</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 12 },
  tile: { width: 36, height: 44, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  copy: { flex: 1, minWidth: 0, gap: 4 },
  text: { ...typography.body, color: colors.text.primary },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  youTag: { backgroundColor: colors.state.positiveBg, borderRadius: radius.full, paddingHorizontal: 6, paddingVertical: 2 },
  youText: { ...typography.caption, color: colors.state.positive },
  meta: { ...typography.small, color: colors.text.secondary, flexShrink: 1 },
  upvote: { alignItems: "center", gap: 2, paddingHorizontal: 4, paddingVertical: 8, minWidth: 36 },
  upvoteCount: { ...typography.caption, color: colors.text.secondary },
  upvoteCountActive: { color: colors.state.positive, fontFamily: typography.smallStrong.fontFamily },
});
