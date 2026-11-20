import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, router } from "expo-router";
import { BlurView } from "expo-blur";
import { SvgXml } from "react-native-svg";
import { useHomeData, homeGardens, homeActions, personName } from "../../data/homeGardens";
import { plantSvg } from "../../data/plantSvg";
import { NavigationCard } from "../../components/NavigationCard";
import { BackChevronIcon, DotsIcon, UpvoteIcon } from "../../components/TabIcon";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";
import type { Plant } from "../../data/homeGardens";

type Stage = keyof typeof plantSvg;
function plantStage(plant: Plant): Stage {
  if (plant.kind === "poll") {
    const total = plant.options.reduce((n, o) => n + o.votes, 0);
    return total >= 30 ? "growing" : "sprout";
  }
  return plant.waters >= 3 ? "growing" : "sprout";
}

function GlassBtn({ onPress, children, style }: { onPress: () => void; children: React.ReactNode; style?: object }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" style={[styles.glassBtn, style]}>
      <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.glass.fill }]} />
      {children}
    </Pressable>
  );
}

export default function PollScreen() {
  const { pollId } = useLocalSearchParams<{ pollId: string }>();
  const data = useHomeData();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState("");

  const plant = data.plants.find(p => p.id === pollId && p.kind === "poll");
  const garden = plant ? homeGardens.find(g => g.id === plant.restaurantId) : null;

  if (!plant || plant.kind !== "poll") {
    return (
      <>
        <Stack.Screen options={{ title: "Poll" }} />
        <View style={styles.errorScreen}>
          <Text style={styles.errorText}>This poll is not available.</Text>
          <NavigationCard href="/" title="Go to Home" />
        </View>
      </>
    );
  }

  const selected = data.votes[plant.id];
  const total = plant.options.reduce((n, o) => n + o.votes, 0);
  const currentUser = data.users.find(u => u.id === data.currentUserId);

  const handlePost = () => {
    if (!draft.trim()) return;
    homeActions.reply(plant.id, draft.trim());
    setDraft("");
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={[styles.flex, { backgroundColor: colors.brand.forest }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={[styles.flex, { backgroundColor: colors.brand.forest }]}>

          {/* Thin green header — just for glass buttons */}
          <View style={[styles.headerBand, { paddingTop: insets.top + 8 }]}>
            <GlassBtn onPress={() => router.back()} style={styles.backBtn}>
              <BackChevronIcon color={colors.text.onBrand} size={20} />
            </GlassBtn>
            <GlassBtn onPress={() => {}} style={styles.moreBtn}>
              <DotsIcon color={colors.text.onBrand} size={20} />
            </GlassBtn>
          </View>

          {/* White content overlapping green */}
          <View style={styles.contentWrapper}>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 80 }]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >

              {/* Main card — inset plant hero + content */}
              <View style={styles.mainCard}>
                {/* Inset plant hero section */}
                <View style={styles.plantHero}>
                  <SvgXml
                    xml={plantSvg[plantStage(plant)]}
                    width={88}
                    height={106}
                    pointerEvents="none"
                  />
                </View>

                {/* Card text content */}
                <View style={styles.cardBody}>
                  <Text style={styles.plantedBy}>
                    Planted by {garden?.name ?? "Garden"}
                  </Text>
                  <Text style={styles.title}>{plant.title}</Text>

                  {/* Vote options */}
                  <View style={styles.optionList}>
                    {plant.options.map(option => {
                      const pct = total > 0 ? Math.round((option.votes / total) * 100) : 0;
                      const isSelected = selected === option.id;
                      return (
                        <Pressable
                          key={option.id}
                          onPress={() => homeActions.vote(plant.id, option.id)}
                          style={[styles.option, isSelected && styles.optionSelected]}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: isSelected }}
                        >
                          {!!selected && (
                            <View style={[styles.fillBar, { width: `${pct}%` }]} />
                          )}
                          <Text style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
                            {option.label}
                          </Text>
                          {!!selected && (
                            <Text style={[styles.optionPct, isSelected && styles.optionPctSelected]}>
                              {isSelected ? "✓ " : ""}{pct}%
                            </Text>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>

                  {/* Stats row */}
                  <View style={styles.statsRow}>
                    <Text style={styles.statText}>
                      <Text style={styles.statIcon}>↑ </Text>{total}
                    </Text>
                    <View style={styles.statDot} />
                    <Text style={styles.statText}>
                      <Text style={styles.statIcon}>💬 </Text>{plant.replies.length}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Replies card */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>
                  Replies{plant.replies.length > 0 ? ` (${plant.replies.length})` : ""}
                </Text>
                {plant.replies.length === 0 ? (
                  <Text style={styles.emptyText}>No replies yet. Start the conversation.</Text>
                ) : (
                  plant.replies.map((reply, i) => {
                    const voted = data.votedReplies.includes(reply.id);
                    return (
                      <View key={reply.id}>
                        {i > 0 && <View style={styles.separator} />}
                        <View style={styles.replyRow}>
                          <View style={styles.avatar}>
                            <Text style={styles.initials}>
                              {data.users.find(u => u.id === reply.authorId)?.initials ?? "?"}
                            </Text>
                          </View>
                          <View style={styles.replyBody}>
                            <Text style={styles.author}>{personName(data, reply.authorId)}</Text>
                            <Text style={styles.replyText}>{reply.text}</Text>
                          </View>
                          <Pressable
                            onPress={() => homeActions.upvoteReply(plant.id, reply.id)}
                            style={styles.upvoteBtn}
                            accessibilityRole="button"
                            accessibilityLabel={`Upvote. ${reply.upvotes} votes`}
                            accessibilityState={{ selected: voted }}
                          >
                            <UpvoteIcon color={voted ? colors.state.positive : colors.text.secondary} size={16} />
                            <Text style={[styles.upvoteCount, voted && styles.upvoteCountActive]}>
                              {reply.upvotes}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>

            </ScrollView>

            {/* Sticky composer */}
            <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
              <View style={styles.composerAvatar}>
                <Text style={styles.composerInitials}>{currentUser?.initials ?? "?"}</Text>
              </View>
              <TextInput
                style={styles.composerInput}
                placeholder="Add a reply…"
                placeholderTextColor={colors.text.tertiary}
                value={draft}
                onChangeText={setDraft}
                returnKeyType="send"
                onSubmitEditing={handlePost}
                blurOnSubmit
                maxLength={500}
              />
              {draft.trim().length > 0 && (
                <Pressable onPress={handlePost} style={styles.postBtn} accessibilityRole="button">
                  <Text style={styles.postLabel}>Post</Text>
                </Pressable>
              )}
            </View>
          </View>

        </View>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },

  // Green header band — just tall enough for glass buttons
  headerBand: {
    backgroundColor: colors.brand.forest,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {},
  moreBtn: {},

  // Glass button
  glassBtn: {
    width: 38, height: 38, borderRadius: 19, overflow: "hidden",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18, shadowRadius: 6, elevation: 4,
  },

  // White content wrapper
  contentWrapper: {
    flex: 1,
    backgroundColor: colors.bg.page,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -4,
    overflow: "hidden",
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, gap: 10 },

  // Main card (plant hero + content, no outer padding)
  mainCard: {
    backgroundColor: colors.bg.card,
    borderRadius: 16,
    overflow: "hidden",
  },
  plantHero: {
    backgroundColor: colors.bg.inset,
    height: 180,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    padding: 16,
    gap: 10,
  },
  plantedBy: { ...typography.small, color: colors.text.secondary },
  title: { ...typography.display, color: colors.text.primary },

  // Vote options
  optionList: { gap: 8 },
  option: {
    backgroundColor: colors.bg.inset,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    position: "relative",
  },
  optionSelected: { backgroundColor: colors.state.positiveBg },
  fillBar: {
    position: "absolute", left: 0, top: 0, bottom: 0,
    backgroundColor: colors.state.positiveBg, borderRadius: 10,
  },
  optionLabel: { ...typography.body, color: colors.text.primary, flex: 1 },
  optionLabelSelected: { ...typography.bodyStrong, color: colors.state.positive },
  optionPct: { ...typography.smallStrong, color: colors.text.secondary },
  optionPctSelected: { color: colors.state.positive },

  // Stats row
  statsRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 2 },
  statText: { ...typography.small, color: colors.text.secondary },
  statIcon: { color: colors.text.tertiary },
  statDot: {
    width: 3, height: 3, borderRadius: 1.5,
    backgroundColor: colors.text.tertiary,
  },

  // Replies card
  card: { backgroundColor: colors.bg.card, borderRadius: 16, padding: 16, gap: 12 },
  cardTitle: { ...typography.heading, color: colors.text.primary },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  emptyText: { ...typography.body, color: colors.text.secondary },

  replyRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  avatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.state.positiveBg,
    alignItems: "center", justifyContent: "center",
    flexShrink: 0,
  },
  initials: { ...typography.caption, color: colors.state.positive },
  replyBody: { flex: 1, gap: 2 },
  author: { ...typography.smallStrong, color: colors.text.primary },
  replyText: { ...typography.body, color: colors.text.primary, lineHeight: 22 },
  upvoteBtn: {
    alignItems: "center", gap: 2,
    paddingHorizontal: 4, paddingVertical: 8,
    minWidth: 32, flexShrink: 0,
  },
  upvoteCount: { ...typography.caption, color: colors.text.secondary },
  upvoteCountActive: { color: colors.state.positive },

  // Composer
  composer: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 16, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: colors.separator,
    backgroundColor: colors.bg.card,
  },
  composerAvatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.state.positiveBg,
    alignItems: "center", justifyContent: "center",
  },
  composerInitials: { ...typography.caption, color: colors.state.positive },
  composerInput: {
    flex: 1, backgroundColor: colors.bg.inset,
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10,
    ...typography.body, color: colors.text.primary,
  },
  postBtn: {
    backgroundColor: colors.brand.forest, borderRadius: 16,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  postLabel: { ...typography.smallStrong, color: colors.text.inverse },

  // Error
  errorScreen: { flex: 1, backgroundColor: colors.bg.page, padding: 20 },
  errorText: { ...typography.body, color: colors.text.secondary, marginBottom: 16 },
});
