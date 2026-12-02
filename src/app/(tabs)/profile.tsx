import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useHomeData, homeActions } from '../../data/homeGardens';
import { SeedRow } from '../../components/SeedRow';
import { GearIcon } from '../../components/TabIcon';
import { useProfileName } from '../../hooks/useProfileName';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const data = useHomeData();
  const user = data.users.find(u => u.id === data.currentUserId);

  const { name, setName } = useProfileName(user?.name ?? 'You');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const mySeeds = data.seeds.filter(s => s.authorId === data.currentUserId);
  const upvotesReceived = mySeeds.reduce((n, s) => n + s.upvotes, 0);
  const watersGiven = data.watered.length;

  function startEdit() { setDraft(name); setEditing(true); }
  function saveEdit() { void setName(draft); setEditing(false); }
  function cancelEdit() { setEditing(false); }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 110 }]}
      >
        <View style={[styles.band, { height: insets.top + 190 }]} />

        {/* Top row: kicker + gear */}
        <View style={styles.topRow}>
          <Text style={styles.kicker}>Your space</Text>
          <Pressable
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Open settings"
          >
            <GearIcon color={colors.text.onBrand} size={22} />
          </Pressable>
        </View>

        {/* Avatar + name + edit */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.initials}>{user?.initials ?? '??'}</Text>
          </View>
          <View style={styles.nameBlock}>
            {editing ? (
              <TextInput
                style={styles.nameInput}
                value={draft}
                onChangeText={setDraft}
                autoFocus
                maxLength={40}
                returnKeyType="done"
                onSubmitEditing={saveEdit}
                accessibilityLabel="Edit your name"
                selectionColor={colors.glass.strong}
              />
            ) : (
              <Text style={styles.displayName} numberOfLines={1}>{name}</Text>
            )}
            {editing ? (
              <View style={styles.editActions}>
                <Pressable
                  onPress={saveEdit}
                  style={styles.saveBtn}
                  accessibilityRole="button"
                >
                  <Text style={styles.saveBtnLabel}>Save</Text>
                </Pressable>
                <Pressable onPress={cancelEdit} accessibilityRole="button" hitSlop={8}>
                  <Text style={styles.cancelLabel}>Cancel</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable onPress={startEdit} accessibilityRole="button" hitSlop={8}>
                <Text style={styles.editLabel}>Edit profile</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Impact */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your impact</Text>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statNum}>{mySeeds.length}</Text>
              <Text style={styles.statLabel}>Seeds{'\n'}submitted</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statNum}>{upvotesReceived}</Text>
              <Text style={styles.statLabel}>Upvotes{'\n'}received</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statNum}>{watersGiven}</Text>
              <Text style={styles.statLabel}>Ideas{'\n'}watered</Text>
            </View>
          </View>
        </View>

        {/* My seeds */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>My seeds</Text>
            {mySeeds.length > 0 && (
              <View style={styles.countPill}>
                <Text style={styles.countText}>{mySeeds.length}</Text>
              </View>
            )}
          </View>
          {mySeeds.length === 0 ? (
            <Text style={styles.emptyText}>
              Submit your first idea in any garden's seed tray.
            </Text>
          ) : (
            mySeeds.map((seed, i) => (
              <View key={seed.id}>
                {i > 0 && <View style={styles.separator} />}
                <SeedRow
                  seed={seed}
                  data={data}
                  onUpvote={() => homeActions.upvoteSeed(seed.id)}
                />
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.brand.forest },
  scroll: { flex: 1, backgroundColor: colors.bg.page },
  content: { paddingHorizontal: 20, gap: 14 },
  band: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.brand.forest },
  topRow: { height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { ...typography.small, color: colors.text.onBrand },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.glass.fill,
    alignItems: 'center', justifyContent: 'center',
  },
  pressed: { opacity: 0.65 },
  profileHeader: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingBottom: 6 },
  avatar: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.state.positiveBg,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  initials: { ...typography.titleSmall, color: colors.state.positive },
  nameBlock: { flex: 1, gap: 6 },
  displayName: { ...typography.title, color: colors.text.onBrand },
  nameInput: {
    ...typography.title,
    color: colors.text.onBrand,
    borderBottomWidth: 1,
    borderBottomColor: colors.glass.strong,
    paddingVertical: 2,
  },
  editActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  saveBtn: {
    backgroundColor: colors.glass.fill,
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8,
  },
  saveBtnLabel: { ...typography.smallStrong, color: colors.text.onBrand },
  cancelLabel: { ...typography.small, color: colors.text.onBrandSecondary },
  editLabel: { ...typography.small, color: colors.text.onBrandSecondary },
  card: { backgroundColor: colors.bg.card, padding: 16, borderRadius: 12, gap: 12 },
  cardTitle: { ...typography.heading, color: colors.text.accent },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  countPill: {
    backgroundColor: colors.state.positiveBg,
    borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2,
  },
  countText: { ...typography.caption, color: colors.state.positive },
  statsRow: { flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statNum: { ...typography.stat, color: colors.text.primary },
  statLabel: { ...typography.small, color: colors.text.secondary, textAlign: 'center' },
  statDivider: { width: 1, height: 48, backgroundColor: colors.separator },
  separator: { height: 1, backgroundColor: colors.separator, marginHorizontal: -16 },
  emptyText: { ...typography.body, color: colors.text.secondary },
});
