import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams } from "expo-router";
import { SvgXml } from "react-native-svg";
import { homeGardens, useHomeData } from "../../data/homeGardens";
import { plantSvg } from "../../data/plantSvg";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";

export default function CollectionScreen() {
  const { gardenId } = useLocalSearchParams<{ gardenId: string }>();
  const data = useHomeData();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const garden = homeGardens.find(g => g.id === gardenId);
  const blooms = data.blooms.filter(b => b.restaurantId === gardenId);

  const COLS = 3;
  const OUTER_PAD = 20;
  const CARD_PAD = 16;
  const GAP = 12;
  const tileSize = (width - OUTER_PAD * 2 - CARD_PAD * 2 - GAP * (COLS - 1)) / COLS;

  return (
    <>
      <Stack.Screen options={{ title: "Collection" }} />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      >
        <View style={styles.card}>
          <Text style={styles.gardenName}>{garden?.name ?? "Garden"}</Text>
          {blooms.length === 0 ? (
            <Text style={styles.empty}>No blooms yet.</Text>
          ) : (
            <View style={styles.grid}>
              {blooms.map(bloom => (
                <View key={bloom.id} style={[styles.tile, { width: tileSize, height: tileSize }]}>
                  <SvgXml
                    xml={plantSvg.budding}
                    width={tileSize * 0.65}
                    height={tileSize * 0.75}
                    pointerEvents="none"
                  />
                  <Text style={styles.tileLabel} numberOfLines={2}>{bloom.title}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg.page },
  content: { paddingHorizontal: 20, paddingTop: 20 },

  card: {
    backgroundColor: colors.bg.card,
    borderRadius: 16,
    padding: 16,
    gap: 16,
  },
  gardenName: { ...typography.heading, color: colors.text.primary },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: {
    backgroundColor: colors.bg.inset,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: 8,
  },
  tileLabel: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: "center",
  },
  empty: { ...typography.body, color: colors.text.secondary },
});
