import { Pressable, StyleSheet, Text, View } from "react-native";
import { PlaceholderScreen } from "../../components/PlaceholderScreen";
import { useTourContext } from "../../tour/TourContext";
import { resetTour } from "../../tour/tourStorage";
import { useHomeData } from "../../data/homeGardens";
import { homeGardens } from "../../data/homeGardens";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";

export default function ProfileScreen() {
  const { startTour } = useTourContext();
  const data = useHomeData();

  const handleRestartTour = async () => {
    // Clear the completion flag so the tour is considered fresh.
    await resetTour();
    const gardenId = data.joinedIds[0] ?? homeGardens[0]?.id ?? '';
    startTour(gardenId);
  };

  return (
    <PlaceholderScreen
      title="Your profile"
      description="Your seeds, contributions, and preferences will appear here."
    >
      <Pressable
        onPress={() => { void handleRestartTour(); }}
        style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Restart app tour"
      >
        <Text style={styles.label}>Restart tour</Text>
      </Pressable>
    </PlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  btn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.brand.forest,
    alignSelf: "center",
  },
  label: {
    ...typography.bodyStrong,
    color: colors.text.onBrand,
  },
  pressed: { opacity: 0.65 },
});
