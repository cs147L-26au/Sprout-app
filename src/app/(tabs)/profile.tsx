import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { SvgXml } from 'react-native-svg';
import { useHomeData } from '../../data/homeGardens';
import { plantSvg } from '../../data/plantSvg';
import { useProfileName } from '../../hooks/useProfileName';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

type SeedFilter = 'All' | 'In tray' | 'Growing' | 'Bloomed';
const FILTERS: SeedFilter[] = ['All', 'In tray', 'Growing', 'Bloomed'];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const data = useHomeData();
  const user = data.users.find(u => u.id === data.currentUserId);

  const { name, setName } = useProfileName(user?.name ?? 'You');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState<SeedFilter>('All');

  const mySeeds = data.seeds.filter(s => s.authorId === data.currentUserId);
  const plantedCount = data.plants.filter(p => data.joinedIds.includes(p.restaurantId)).length;
  const bloomedCount = data.blooms.filter(b => data.joinedIds.includes(b.restaurantId)).length;

  const bloomTitles = new Set(data.blooms.map(b => b.title.toLowerCase()));
  const plantTitles = new Set(data.plants.map(p => p.title.toLowerCase()));
  const seedStatus = (text: string): SeedFilter => {
    const t = text.toLowerCase();
    if (bloomTitles.has(t)) return 'Bloomed';
    if (plantTitles.has(t)) return 'Growing';
    return 'In tray';
  };

  const visibleSeeds = filter === 'All' ? mySeeds : mySeeds.filter(s => seedStatus(s.text) === filter);

  function startEdit() { setDraft(name); setEditing(true); }
  function saveEdit() { void setName(draft); setEditing(false); }
  function cancelEdit() { setEditing(false); }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      {/* Green header — same pattern as Home/Discover */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.kicker}>Profile</Text>

        <View style={styles.profileRow}>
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
                <Pressable onPress={saveEdit} style={styles.saveBtn} accessibilityRole="button">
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
      </View>

      {/* White content wrapper — same pattern as Discover/poll/discussion */}
      <View style={[styles.contentWrapper, { marginBottom: Math.max(insets.bottom, 12) + 64 }]}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Stats card */}
          <View style={styles.card}>
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statNum}>{mySeeds.length}</Text>
                <Text style={styles.statLabel}>Seeds{'\n'}sent</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.stat}>
                <Text style={styles.statNum}>{plantedCount}</Text>
                <Text style={styles.statLabel}>Planted</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.stat}>
                <Text style={styles.statNum}>{bloomedCount}</Text>
                <Text style={styles.statLabel}>Bloomed</Text>
              </View>
            </View>
          </View>

          {/* Your seeds */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your seeds</Text>

            <View style={styles.chips}>
              {FILTERS.map(f => (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[styles.chip, filter === f && styles.chipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filter === f }}
                >
                  <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>{f}</Text>
                </Pressable>
              ))}
            </View>

            {visibleSeeds.length === 0 ? (
              <Text style={styles.emptyText}>
                {filter === 'All'
                  ? "Submit your first idea in any garden's seed tray."
                  : `No ${filter.toLowerCase()} seeds yet.`}
              </Text>
            ) : (
              visibleSeeds.map((seed, i) => {
                const status = seedStatus(seed.text);
                const garden = data.gardens.find(g => g.id === seed.restaurantId);
                const svgKey = status === 'Bloomed' ? 'budding' : status === 'Growing' ? 'growing' : 'seed';
                return (
                  <View key={seed.id}>
                    {i > 0 && <View style={styles.separator} />}
                    <View style={styles.seedRow}>
                      <View style={styles.seedTile}>
                        <SvgXml xml={plantSvg[svgKey]} width={32} height={40} />
                      </View>
                      <View style={styles.seedCopy}>
                        <Text style={styles.seedText} numberOfLines={2}>{seed.text}</Text>
                        <Text style={styles.seedMeta} numberOfLines={1}>
                          {garden?.name ?? 'Garden'}
                          {status !== 'In tray' && (
                            <Text style={status === 'Bloomed' ? styles.bloomBadge : styles.growBadge}>
                              {' · '}{status}
                            </Text>
                          )}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.brand.forest },

  // Green header
  header: {
    backgroundColor: colors.brand.forest,
    paddingHorizontal: 20,
    paddingBottom: 28,
    gap: 14,
  },
  kicker: { ...typography.small, color: colors.text.onBrandSecondary },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  initials: { ...typography.title, color: colors.text.onBrand },
  nameBlock: { flex: 1, gap: 4 },
  displayName: { ...typography.display, color: colors.text.onBrand },
  nameInput: {
    ...typography.display,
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

  // White content wrapper (same pattern as Discover)
  contentWrapper: {
    flex: 1,
    backgroundColor: colors.bg.page,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
    overflow: 'hidden',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 20, gap: 14 },

  // Cards
  card: { backgroundColor: colors.bg.card, borderRadius: 16, padding: 16, gap: 12 },
  cardTitle: { ...typography.heading, color: colors.text.primary },

  // Stats
  statsRow: { flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statNum: { ...typography.stat, color: colors.text.primary },
  statLabel: { ...typography.small, color: colors.text.secondary, textAlign: 'center' },
  statDivider: { width: 1, height: 48, backgroundColor: colors.separator },

  // Filter chips
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 20, backgroundColor: colors.bg.inset,
  },
  chipActive: { backgroundColor: colors.brand.forest },
  chipText: { ...typography.smallStrong, color: colors.text.secondary },
  chipTextActive: { color: colors.text.onBrand },

  // Seed rows
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  seedRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  seedTile: {
    width: 44, height: 52, borderRadius: 10,
    backgroundColor: colors.bg.inset,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  seedCopy: { flex: 1, gap: 3 },
  seedText: { ...typography.bodyStrong, color: colors.text.primary },
  seedMeta: { ...typography.small, color: colors.text.secondary },
  bloomBadge: { ...typography.small, color: colors.state.bloom },
  growBadge: { ...typography.small, color: colors.state.positive },

  emptyText: { ...typography.body, color: colors.text.secondary },
});
