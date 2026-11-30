import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { homeStore, submittedIdeas, useHomeData } from '../../data/homeGardens';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';

export default function ProfileScreen() {
  const data = useHomeData();
  const user = data.users.find(u => u.id === data.currentUserId);
  const insets = useSafeAreaInsets();
  return <View style={{ flex: 1, padding: 24, paddingTop: insets.top + 24, gap: 20, backgroundColor: colors.bg.page }}>
    <Text style={typography.title}>{user?.name ?? 'Your profile'}</Text>
    <Text style={typography.body}>{data.joinedIds.length} gardens joined · {submittedIdeas(data).length} ideas submitted</Text>
    <Pressable accessibilityRole="button" onPress={() => homeStore.load()}><Text style={{ ...typography.bodyStrong, color: colors.brand.forest }}>Refresh garden data</Text></Pressable>
  </View>;
}
