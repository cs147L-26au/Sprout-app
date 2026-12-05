import { Card } from "../../components/Card";
import { PlotTile } from "../../components/PlotTile";
import { PlotPopup } from "../../components/PlotPopup";
import { useState } from "react";
import { openPlant } from "../../components/PlantCard";
import { AppText } from "../../components/AppText";
import { colors, typography, metrics, space } from "../../theme";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack, useLocalSearchParams } from "expo-router";
import { useHomeData } from "../../data/homeGardens";
import { flowerSvgForStyle } from "../../data/plantSvg";

export default function CollectionScreen() {
  const { gardenId } = useLocalSearchParams<{ gardenId: string }>();
  const data = useHomeData();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const garden = data.gardens.find(g => g.id === gardenId);
  const blooms = data.blooms.filter(b => b.restaurantId === gardenId);

  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [showPlot, setShowPlot] = useState(false);
  const COLS = 3;
  const OUTER_PAD = space.screen;
  const CARD_PAD = space.lg;
  const GAP = metrics.plotGap;
  const tileSize = (width - OUTER_PAD * 2 - CARD_PAD * 2 - GAP * (COLS - 1)) / COLS;

  return (
    <>
      <Stack.Screen options={{ title: "Collection" }} />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.xl }]}
      >
        <Card>
          <AppText style={styles.gardenName}>{garden?.name ?? "Garden"}</AppText>
          {blooms.length === 0 ? (
            <AppText style={styles.empty}>No blooms yet.</AppText>
          ) : (
            <View style={styles.grid}>
              {blooms.map(bloom => (
                <PlotTile key={bloom.id} square={tileSize} xml={flowerSvgForStyle(data.ideas.find(i => i.id === bloom.id)?.flowerStyle ?? "daisy")} label={bloom.title}
                  onPress={() => { setSelectedPlantId(bloom.id); setShowPlot(true); }} />
              ))}
            </View>
          )}
        </Card>
      </ScrollView>
      <PlotPopup plantId={selectedPlantId} visible={showPlot} onClose={() => setShowPlot(false)} onOpenPlant={openPlant} />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minWidth: 0, backgroundColor: colors.bg.page },
  content: { paddingHorizontal: space.screen, paddingTop: space.screen },

  gardenName: { ...typography.heading, color: colors.text.primary },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: metrics.plotGap },
  empty: { ...typography.body, color: colors.text.secondary },
});
