import { AppText, AppTextInput } from "../../components/AppText";
import { colors, typography, radius, iconSize, space } from "../../theme";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams, router } from "expo-router";
import { BlurView } from "expo-blur";
import { SvgXml } from "react-native-svg";
import { useHomeData, useHomeRequest, homeActions, personName } from "../../data/homeGardens";
import { plantVisual } from "../../data/plantSvg";
import { NavigationCard } from "../../components/NavigationCard";
import { DotsIcon, UpvoteIcon, WaterIcon, CommentIcon } from "../../components/TabIcon";
import { BackButton } from "../../components/BackButton";

function GlassBtn({ onPress, children, style }: { onPress: () => void; children: React.ReactNode; style?: object }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" style={[styles.glassBtn, style]}>
      <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.glass.fill }]} />
      {children}
    </Pressable>
  );
}

export default function DiscussionScreen() {
  const { discussionId } = useLocalSearchParams<{ discussionId: string }>();
  const data = useHomeData();
  const { pending } = useHomeRequest();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState("");

  const plant = data.plants.find(p => p.id === discussionId && p.kind === "discussion");
  const garden = plant ? data.gardens.find(g => g.id === plant.restaurantId) : null;

  if (!plant || plant.kind !== "discussion") {
    return (
      <>
        <Stack.Screen options={{ title: "Discussion" }} />
        <View style={styles.errorScreen}>
          <AppText style={styles.errorText}>This discussion is not available.</AppText>
          <NavigationCard href="/" title="Go to Home" />
        </View>
      </>
    );
  }

  const isWatered = data.watered.includes(plant.id);
  const idea = data.ideas.find(item => item.id === plant.id);
  const dateLabel = (date: string) => new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const currentUser = data.users.find(u => u.id === data.currentUserId);

  const handlePost = async () => {
    if (pending || !draft.trim()) return;
    if (!await homeActions.reply(plant.id, draft.trim())) return;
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
            <BackButton onPress={() => router.back()} />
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
                    xml={plantVisual(plant)}
                    width={88}
                    height={106}
                    pointerEvents="none"
                  />
                </View>

                {/* Card text content */}
                <View style={styles.cardBody}>
                  <AppText style={styles.plantedBy}>
                    Planted by {garden?.name ?? "Garden"}
                  </AppText>
                  <AppText style={styles.title}>{plant.title}</AppText>
                  {!!plant.ownerStory && <View style={styles.ownerNote}>
                    <AppText style={styles.replyText}>
                      <AppText style={styles.author}>{garden?.name}: </AppText>{plant.ownerStory}
                    </AppText>
                  </View>}

                  {/* Water button */}
                  <Pressable
                    disabled={plant.status === "implemented"}
                    onPress={() => homeActions.water(plant.id)}
                    style={[styles.waterBtn, isWatered && styles.waterBtnActive]}
                    accessibilityRole="button"
                    accessibilityLabel={isWatered ? "Remove water" : "Water this idea"}
                  >
                    <WaterIcon color={isWatered ? colors.state.positive : colors.text.secondary} filled={isWatered} size={iconSize.row} />
                    <AppText style={[styles.waterLabel, isWatered && styles.waterLabelActive]}>
                      {plant.status === "implemented" ? "Implemented · Bloomed" : isWatered ? "You watered this" : "Water this idea"}
                    </AppText>
                    <AppText style={[styles.waterCount, isWatered && styles.waterCountActive]}>
                      {plant.waters}
                    </AppText>
                  </Pressable>

                  {/* Stats row */}
                  <View style={styles.statsRow}>
                    <View style={styles.statItem}>
                      <WaterIcon color={isWatered ? colors.state.positive : colors.text.secondary} filled={isWatered} size={iconSize.stat} />
                      <AppText style={[styles.statText, isWatered && styles.waterCountActive]}>{plant.waters}</AppText>
                    </View>
                    <View style={styles.statDot} />
                    <View style={styles.statItem}>
                      <CommentIcon color={colors.text.tertiary} size={iconSize.stat} />
                      <AppText style={styles.statText}>{plant.replies.length}</AppText>
                    </View>
                  </View>
                </View>
              </View>

              {plant.status === "implemented" && idea && <View style={styles.card}>
                <AppText style={styles.cardTitle}>How it grew</AppText>
                <AppText style={styles.plantedBy}>Suggested {dateLabel(idea.createdAt)} by {personName(data, idea.authorId)}</AppText>
                {idea.selectedAt && <AppText style={styles.plantedBy}>Planted {dateLabel(idea.selectedAt)}</AppText>}
                {idea.implementedAt && <AppText style={styles.plantedBy}>Bloomed {dateLabel(idea.implementedAt)}</AppText>}
              </View>}

              {/* Replies card */}
              <View style={styles.card}>
                <AppText style={styles.cardTitle}>
                  Replies{plant.replies.length > 0 ? ` (${plant.replies.length})` : ""}
                </AppText>
                {plant.replies.length === 0 ? (
                  <AppText style={styles.emptyText}>No replies yet. Be the first to respond.</AppText>
                ) : (
                  plant.replies.map((reply, i) => {
                    const voted = data.votedReplies.includes(reply.id);
                    return (
                      <View key={reply.id}>
                        {i > 0 && <View style={styles.separator} />}
                        <View style={styles.replyRow}>
                          <View style={styles.avatar}>
                            <AppText style={styles.initials}>
                              {data.users.find(u => u.id === reply.authorId)?.initials ?? "?"}
                            </AppText>
                          </View>
                          <View style={styles.replyBody}>
                            <AppText style={styles.author}>{personName(data, reply.authorId)}</AppText>
                            <AppText style={styles.replyText}>{reply.text}</AppText>
                          </View>
                          <Pressable
                            onPress={() => homeActions.upvoteReply(plant.id, reply.id)}
                            style={styles.upvoteBtn}
                            accessibilityRole="button"
                            accessibilityLabel={`Upvote. ${reply.upvotes} votes`}
                            accessibilityState={{ selected: voted }}
                          >
                            <UpvoteIcon color={voted ? colors.state.positive : colors.text.secondary} size={16} />
                            <AppText style={[styles.upvoteCount, voted && styles.upvoteCountActive]}>
                              {reply.upvotes}
                            </AppText>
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
                <AppText style={styles.composerInitials}>{currentUser?.initials ?? "?"}</AppText>
              </View>
              <AppTextInput
                style={styles.composerInput}
                placeholder="Add a reply…"
                placeholderTextColor={colors.text.tertiary}
                editable={!pending} value={draft}
                onChangeText={setDraft}
                returnKeyType="send"
                onSubmitEditing={handlePost}
                blurOnSubmit
                maxLength={500}
              />
              {draft.trim().length > 0 && (
                <Pressable disabled={pending} onPress={handlePost} style={styles.postBtn} accessibilityRole="button">
                  <AppText style={styles.postLabel}>Post</AppText>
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
  flex: { flex: 1, minWidth: 0 },

  // Green header band — just tall enough for glass buttons
  headerBand: {
    backgroundColor: colors.brand.forest,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  moreBtn: {},

  // Glass button
  glassBtn: {
    width: 38, height: 38, borderRadius: radius.full, overflow: "hidden",
    alignItems: "center", justifyContent: "center",
    shadowColor: colors.shadow.black, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18, shadowRadius: 6, elevation: 4,
  },

  // White content wrapper
  contentWrapper: {
    flex: 1, minWidth: 0,
    backgroundColor: colors.bg.page,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    marginTop: -4,
    overflow: "hidden",
  },
  scroll: { flex: 1, minWidth: 0 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, gap: 10 },

  // Main card (plant hero + content, no outer padding)
  mainCard: {
    backgroundColor: colors.bg.card,
    borderRadius: radius.card,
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

  // Water button
  waterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.bg.inset,
    borderRadius: radius.inner,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  waterBtnActive: { backgroundColor: colors.state.positiveBg },
  waterLabel: { ...typography.body, color: colors.text.secondary, flex: 1, minWidth: 0 },
  waterLabelActive: { color: colors.state.positive },
  waterCount: { ...typography.bodyStrong, color: colors.text.secondary },
  waterCountActive: { color: colors.state.positive },

  // Stats row
  statsRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 2 },
  statText: { ...typography.small, color: colors.text.secondary },
  statItem: { flexDirection: "row", alignItems: "center", gap: space.xs },
  statDot: {
    width: 3, height: 3, borderRadius: radius.full,
    backgroundColor: colors.text.tertiary,
  },

  // Replies card
  ownerNote: { backgroundColor: colors.bg.inset, borderRadius: radius.inner, padding: space.md },
  card: { backgroundColor: colors.bg.card, borderRadius: radius.card, padding: 16, gap: 12 },
  cardTitle: { ...typography.heading, color: colors.text.primary },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  emptyText: { ...typography.body, color: colors.text.secondary },

  replyRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  avatar: {
    width: 32, height: 32, borderRadius: radius.full,
    backgroundColor: colors.state.positiveBg,
    alignItems: "center", justifyContent: "center",
    flexShrink: 0,
  },
  initials: { ...typography.caption, color: colors.state.positive },
  replyBody: { flex: 1, minWidth: 0, gap: 2 },
  author: { ...typography.smallStrong, color: colors.text.primary },
  replyText: { ...typography.body, color: colors.text.primary, lineHeight: typography.heading.lineHeight },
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
    width: 32, height: 32, borderRadius: radius.full,
    backgroundColor: colors.state.positiveBg,
    alignItems: "center", justifyContent: "center",
  },
  composerInitials: { ...typography.caption, color: colors.state.positive },
  composerInput: {
    flex: 1, minWidth: 0, backgroundColor: colors.bg.inset,
    borderRadius: radius.inner, paddingHorizontal: 16, paddingVertical: 10,
    ...typography.body, color: colors.text.primary,
  },
  postBtn: {
    backgroundColor: colors.brand.forest, borderRadius: radius.card,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  postLabel: { ...typography.smallStrong, color: colors.text.inverse },

  // Error
  errorScreen: { flex: 1, minWidth: 0, backgroundColor: colors.bg.page, padding: 20 },
  errorText: { ...typography.body, color: colors.text.secondary, marginBottom: 16 },
});
