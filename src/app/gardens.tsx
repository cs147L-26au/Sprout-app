import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Image,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { homeGardens, joinedGardens, useHomeData, gardenSummary } from "../data/homeGardens";
import { gardenImages } from "../data/gardenImages";
import { SearchIcon, ChevronRightIcon } from "../components/TabIcon";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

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
          <TextInput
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
            <Text style={styles.empty}>
              {query
                ? "No gardens match your search."
                : "You haven't joined any gardens yet."}
            </Text>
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
                    {gardenImages[garden.id] ? (
                      <Image
                        source={gardenImages[garden.id]}
                        style={styles.photo}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.photo} />
                    )}
                    <View style={styles.rowText}>
                      <Text style={styles.gardenName}>{garden.name}</Text>
                      <Text style={styles.statusLine}>{summary.update}</Text>
                      <Text style={styles.statusLine}>{summary.blooms}</Text>
                    </View>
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
            <Text style={styles.findLabel}>Find more gardens</Text>
            <ChevronRightIcon color={colors.text.tertiary} size={18} />
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg.page },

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
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.text.primary,
  },

  // Scroll
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },

  // Gardens card
  card: {
    backgroundColor: colors.bg.card,
    borderRadius: 16,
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
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: colors.bg.inset,
  },
  rowText: { flex: 1, gap: 2 },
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
