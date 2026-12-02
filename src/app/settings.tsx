import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useTourContext } from '../tour/TourContext';
import { resetTour } from '../tour/tourStorage';
import { useHomeData } from '../data/homeGardens';
import { useActivityBadge } from '../hooks/usePreferences';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { startTour } = useTourContext();
  const data = useHomeData();
  const { enabled: badgeEnabled, toggle: toggleBadge } = useActivityBadge();
  const version = Constants.expoConfig?.version ?? '1.0.0';

  async function handleHowItWorks() {
    await resetTour();
    router.back();
    const gardenId = data.joinedIds[0] ?? data.gardens[0]?.id ?? '';
    startTour(gardenId);
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
    >
      <Text style={styles.sectionLabel}>NOTIFICATIONS</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Activity badge</Text>
          <Switch
            value={badgeEnabled}
            onValueChange={toggleBadge}
            trackColor={{ false: colors.border, true: colors.brand.forest }}
            thumbColor={colors.bg.card}
            accessibilityLabel="Toggle activity badge"
          />
        </View>
        <Text style={styles.hint}>
          Shows a dot on the bell icon when there is new activity in your gardens.
        </Text>
      </View>

      <Text style={styles.sectionLabel}>LEARN</Text>
      <View style={styles.card}>
        <Pressable
          onPress={() => { void handleHowItWorks(); }}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Replay onboarding tour"
        >
          <Text style={styles.rowLabel}>How Sprout works</Text>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionLabel}>ABOUT</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Version</Text>
          <Text style={styles.rowValue}>{version}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.rowLabel}>CS147L · Stanford University</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg.page },
  content: { padding: 20, gap: 8 },
  sectionLabel: {
    ...typography.caption,
    color: colors.text.tertiary,
    letterSpacing: 0.6,
    marginTop: 12,
    marginBottom: 4,
    marginLeft: 4,
  },
  card: { backgroundColor: colors.bg.card, borderRadius: 12, overflow: 'hidden' },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14, minHeight: 52,
  },
  rowLabel: { ...typography.body, color: colors.text.primary, flex: 1 },
  rowValue: { ...typography.body, color: colors.text.secondary },
  chevron: { fontSize: 20, color: colors.text.tertiary },
  hint: {
    ...typography.small, color: colors.text.secondary,
    paddingHorizontal: 16, paddingBottom: 14, marginTop: -8,
  },
  divider: { height: 1, backgroundColor: colors.separator, marginHorizontal: 16 },
  pressed: { opacity: 0.65 },
});
