import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { homeStore, submittedIdeas, useHomeData } from '../../data/homeGardens';
import { useTourContext } from '../../tour/TourContext';
import { resetTour } from '../../tour/tourStorage';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

export default function ProfileScreen() {
  const data = useHomeData();
  const user = data.users.find(u => u.id === data.currentUserId);
  const insets = useSafeAreaInsets();
  const { startTour } = useTourContext();

  const handleRestartTour = async () => {
    await resetTour();
    const gardenId = data.joinedIds[0] ?? data.gardens[0]?.id ?? '';
    startTour(gardenId);
  };

  return (
    <View style={{ flex: 1, padding: 24, paddingTop: insets.top + 24, gap: 20, backgroundColor: colors.bg.page }}>
      <Text style={typography.title}>{user?.name ?? 'Your profile'}</Text>
      <Text style={typography.body}>{data.joinedIds.length} gardens joined · {submittedIdeas(data).length} ideas submitted</Text>
      <Pressable accessibilityRole="button" onPress={() => homeStore.load()}>
        <Text style={{ ...typography.bodyStrong, color: colors.brand.forest }}>Refresh garden data</Text>
      </Pressable>
      <Pressable
        onPress={() => { void handleRestartTour(); }}
        style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Restart app tour"
      >
        <Text style={styles.label}>How Sprout works</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.brand.forest,
    alignSelf: 'flex-start',
  },
  label: { ...typography.bodyStrong, color: colors.text.onBrand },
  pressed: { opacity: 0.65 },
});
