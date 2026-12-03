import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { homeStore, submittedIdeas, useHomeData } from '../../data/homeGardens';
import { useTourContext } from '../../tour/TourContext';
import { resetTour } from '../../tour/tourStorage';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { authService } from '../../services/supabase';
import { useAuth } from '../../auth/AuthContext';
import { AuthButton, AuthError } from '../../auth/AuthUI';

export default function ProfileScreen() {
  const data = useHomeData();
  const user = data.users.find(u => u.id === data.currentUserId);
  const insets = useSafeAreaInsets();
  const { startTour } = useTourContext();
  const { session, openAuth } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleRestartTour = async () => {
    await resetTour(data.currentUserId);
    const gardenId = data.joinedIds[0] ?? data.gardens[0]?.id ?? '';
    startTour(gardenId);
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setAuthError(null);
    try { await authService.signOut(); }
    catch (error) { setAuthError(error instanceof Error ? error.message : 'Unable to sign out. Please try again.'); }
    finally { setSigningOut(false); }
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
      <View style={{ marginTop: 'auto', gap: 12, paddingBottom: Math.max(insets.bottom + 76, 106) }}>
        <AuthError message={authError} />
        {session?.user.is_anonymous
          ? <AuthButton label="Sign in or create an account" onPress={openAuth} />
          : <AuthButton label={signingOut ? 'Signing out…' : 'Sign out'} onPress={() => { void handleSignOut(); }} busy={signingOut} secondary />}
      </View>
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
