import { AppText, AppTextInput } from "../components/AppText";
import { colors, typography, radius } from "../theme";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Photo } from "../components/Photo";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { SvgXml } from "react-native-svg";
import { joinedGardens, useHomeData, gardenSummary } from "../data/homeGardens";
import { gardenImages } from "../data/gardenImages";
import { gardenBloomSvg } from "../data/plantSvg";
import { SearchIcon, ChevronRightIcon } from "../components/TabIcon";

export default function GardensScreen() {
  const data = useHomeData();
  const [query, setQuery] = useState("");
  const matches = (name: string) =>
    name.toLowerCase().includes(query.trim().toLowerCase());
  const joined = joinedGardens(data).filter((g) => matches(g.name));

  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      {/* Dark green search extension (matches header colour) */}
      <View style={styles.searchSection}>
        <View style={styles.searchRow}>
          <SearchIcon color={colors.text.tertiary} size={18} />
          <AppTextInput
            accessibilityLabel="Search your gardens"
            placeholder="Search your gardens"
            placeholderTextColor={colors.text.tertiary}
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
            returnKeyType="search"
          />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Joined gardens card */}
        <View style={styles.card}>
          {joined.length === 0 ? (
            <AppText style={styles.empty}>
              {query
                ? "No gardens match your search."
                : "You haven't joined any gardens yet."}
            </AppText>
          ) : (
            joined.map((garden, i) => {
              const summary = gardenSummary(data, garden.id);
              return (
                <View key={garden.id}>
                  {i > 0 && <View style={styles.separator} />}
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/garden/[gardenId]",
                        params: { gardenId: garden.id },
                      })
                    }
                    style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${garden.name}`}
                  >
                    <Photo source={gardenImages[garden.id]} style={styles.photo} />
                    <View style={styles.rowText}>
                      <AppText style={styles.gardenName} numberOfLines={1} ellipsizeMode="tail">{garden.name}</AppText>
                      <AppText style={styles.statusLine}>{summary.update}</AppText>
                      <AppText style={styles.statusLine}>{summary.blooms}</AppText>
                    </View>
                    <SvgXml xml={gardenBloomSvg(data, garden.id)} width={26} height={32} pointerEvents="none" />
                    <ChevronRightIcon color={colors.text.tertiary} size={18} />
                  </Pressable>
                </View>
              );
            })
          )}

          {/* Find more gardens */}
          <View style={styles.separator} />
          <Pressable
            onPress={() => router.push("/discover" as never)}
            style={({ pressed }) => [styles.findRow, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <AppText style={styles.findLabel}>Find more gardens</AppText>
            <ChevronRightIcon color={colors.text.tertiary} size={18} />
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minWidth: 0, backgroundColor: colors.bg.page },

  // Dark green search area (extends header)
  searchSection: {
    backgroundColor: colors.brand.forest,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bg.card,
    borderRadius: radius.card,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1, minWidth: 0,
    ...typography.body,
    color: colors.text.primary,
  },

  // Scroll
  scroll: { flex: 1, minWidth: 0 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },

  // Gardens card
  card: {
    backgroundColor: colors.bg.card,
    borderRadius: radius.card,
    overflow: "hidden",
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
    marginLeft: 84,
  },

  // Garden row
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  photo: {
    width: 56,
    height: 56,
    borderRadius: radius.inner,
    overflow: "hidden",
    backgroundColor: colors.bg.inset,
  },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  gardenName: { ...typography.bodyStrong, color: colors.text.primary },
  statusLine: { ...typography.small, color: colors.text.secondary },
  pressed: { opacity: 0.65 },

  // Find more row
  findRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  findLabel: { ...typography.bodyStrong, color: colors.text.primary },

  // Empty state
  empty: {
    ...typography.body,
    color: colors.text.secondary,
    padding: 16,
  },
});
