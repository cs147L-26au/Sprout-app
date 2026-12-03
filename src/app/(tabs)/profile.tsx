import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { SvgXml } from 'react-native-svg';
import { router } from 'expo-router';
import { useHomeData } from '../../data/homeGardens';
import { plantSvg } from '../../data/plantSvg';
import { useProfileName } from '../../hooks/useProfileName';
import { ChevronRightIcon } from '../../components/TabIcon';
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
  const joinedGardens = data.joinedIds.map(id => data.gardens.find(g => g.id === id)).filter(Boolean) as typeof data.gardens;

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

      {/* Green header */}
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
                selectionColor={colors.glass.strong}
              />
            ) : (
              <Text style={styles.displayName} numberOfLines={1}>{name}</Text>
            )}
            {editing ? (
              <View style={styles.editActions}>
                <Pressable onPress={saveEdit} style={styles.saveBtn}>
                  <Text style={styles.saveBtnLabel}>Save</Text>
                </Pressable>
                <Pressable onPress={cancelEdit} hitSlop={8}>
                  <Text style={styles.cancelLabel}>Cancel</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable onPress={startEdit} hitSlop={8}>
                <Text style={styles.editLabel}>Edit name</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {/* White content */}
      <View style={styles.contentWrapper}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 110 }]}
          showsVerticalScrollIndicator={false}
        >

          {/* Stats */}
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

          {/* Joined gardens */}
          {joinedGardens.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Your gardens</Text>
              {joinedGardens.map((garden, i) => (
                <View key={garden.id}>
                  {i > 0 && <View style={styles.separator} />}
                  <Pressable
                    onPress={() => router.push({ pathname: '/garden/[gardenId]', params: { gardenId: garden.id } })}
                    style={({ pressed }) => [styles.gardenRow, pressed && styles.pressed]}
                  >
                    <View style={styles.gardenDot} />
                    <View style={styles.gardenCopy}>
                      <Text style={styles.gardenName}>{garden.name}</Text>
                      <Text style={styles.gardenCats} numberOfLines={1}>{garden.categories}</Text>
                    </View>
                    <ChevronRightIcon color={colors.text.tertiary} size={16} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          {/* Your seeds */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your seeds</Text>
            <View style={styles.chips}>
              {FILTERS.map(f => (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[styles.chip, filter === f && styles.chipActive]}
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
                        <SvgXml xml={plantSvg[svgKey]} width={30} height={38} />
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

          {/* Settings */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Settings</Text>
            {[
              { label: 'Notifications', onPress: () => {} },
              { label: 'Help & feedback', onPress: () => {} },
              { label: 'Sign out', onPress: () => {}, destructive: true },
            ].map((item, i) => (
              <View key={item.label}>
                {i > 0 && <View style={styles.separator} />}
                <Pressable
                  onPress={item.onPress}
                  style={({ pressed }) => [styles.settingsRow, pressed && styles.pressed]}
                >
                  <Text style={[styles.settingsLabel, item.destructive && styles.destructive]}>
                    {item.label}
                  </Text>
                  {!item.destructive && <ChevronRightIcon color={colors.text.tertiary} size={16} />}
                </Pressable>
              </View>
            ))}
          </View>

        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.brand.forest },

  header: {
    backgroundColor: colors.brand.forest,
    paddingHorizontal: 20,
    paddingBottom: 28,
    gap: 16,
  },
  kicker: { ...typography.small, color: colors.text.onBrandSecondary },

  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: colors.state.positiveBg,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  initials: { ...typography.titleSmall, color: colors.state.positive },
  nameBlock: { flex: 1, gap: 4 },
  displayName: { ...typography.title, color: colors.text.onBrand },
  nameInput: {
    ...typography.title, color: colors.text.onBrand,
    borderBottomWidth: 1, borderBottomColor: colors.glass.strong,
    paddingVertical: 2,
  },
  editActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  saveBtn: {
    backgroundColor: colors.glass.fill,
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8,
  },
  saveBtnLabel: { ...typography.smallStrong, color: colors.text.onBrand },
  cancelLabel: { ...typography.small, color: colors.text.onBrandSecondary },
  editLabel: { ...typography.small, color: colors.text.onBrandSecondary },

  contentWrapper: {
    flex: 1,
    backgroundColor: colors.bg.page,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
    overflow: 'hidden',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, gap: 12 },

  card: { backgroundColor: colors.bg.card, borderRadius: 16, padding: 16, gap: 12 },
  cardTitle: { ...typography.heading, color: colors.text.primary },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  pressed: { opacity: 0.65 },

  statsRow: { flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statNum: { ...typography.stat, color: colors.text.primary },
  statLabel: { ...typography.small, color: colors.text.secondary, textAlign: 'center' },
  statDivider: { width: 1, height: 48, backgroundColor: colors.separator },

  gardenRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  gardenDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.state.positiveBg, flexShrink: 0 },
  gardenCopy: { flex: 1 },
  gardenName: { ...typography.bodyStrong, color: colors.text.primary },
  gardenCats: { ...typography.small, color: colors.text.secondary },

  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: colors.bg.inset },
  chipActive: { backgroundColor: colors.brand.forest },
  chipText: { ...typography.smallStrong, color: colors.text.secondary },
  chipTextActive: { color: colors.text.onBrand },

  seedRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  seedTile: {
    width: 44, height: 52, borderRadius: 10,
    backgroundColor: colors.bg.inset,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  seedCopy: { flex: 1, gap: 3 },
  seedText: { ...typography.bodyStrong, color: colors.text.primary },
  seedMeta: { ...typography.small, color: colors.text.secondary },
  bloomBadge: { ...typography.small, color: colors.state.bloom },
  growBadge: { ...typography.small, color: colors.state.positive },

  settingsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  settingsLabel: { ...typography.body, color: colors.text.primary },
  destructive: { color: colors.state.destructive },

  emptyText: { ...typography.body, color: colors.text.secondary },
});
