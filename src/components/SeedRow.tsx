import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { plantSvg } from "../data/plantSvg";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";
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
        <Text style={styles.text} numberOfLines={3}>{seed.text}</Text>
        <View style={styles.metaRow}>
          {isOwn && <View style={styles.youTag}><Text style={styles.youText}>You</Text></View>}
          <Text style={styles.meta}>{metaText}</Text>
        </View>
      </View>
      <Pressable
        onPress={onUpvote}
        style={styles.upvote}
        accessibilityRole="button"
        accessibilityLabel={`Upvote. ${seed.upvotes} votes`}
        accessibilityState={{ selected: voted }}
      >
        <Image
          source={require("../../assets/icons/upvote.png")}
          style={[styles.upvoteIcon, { tintColor: voted ? colors.state.positive : colors.text.secondary }]}
        />
        <Text style={[styles.upvoteCount, voted && styles.upvoteCountActive]}>{seed.upvotes}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 12 },
  tile: { width: 36, height: 44, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  copy: { flex: 1, gap: 4 },
  text: { ...typography.body, color: colors.text.primary },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  youTag: { backgroundColor: colors.state.positiveBg, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  youText: { ...typography.caption, color: colors.state.positive },
  meta: { ...typography.small, color: colors.text.secondary, flexShrink: 1 },
  upvote: { alignItems: "center", gap: 2, paddingHorizontal: 4, paddingVertical: 8, minWidth: 36 },
  upvoteIcon: { width: 18, height: 18, resizeMode: "contain" },
  upvoteCount: { ...typography.caption, color: colors.text.secondary },
  upvoteCountActive: { color: colors.state.positive },
});
