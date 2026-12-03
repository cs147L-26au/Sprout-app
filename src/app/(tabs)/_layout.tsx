import { Tabs } from "expo-router";
import { StyleSheet } from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../theme/colors";
import { typography, fonts } from "../../theme/typography";
import { HomeIcon, DiscoverIcon, ProfileIcon } from "../../components/TabIcon";

const tabIcons = {
  index: HomeIcon,
  discover: DiscoverIcon,
  profile: ProfileIcon,
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={({ route }) => ({
      headerStyle: { backgroundColor: colors.bg.page },
      headerTintColor: colors.text.primary,
      headerTitleStyle: { fontFamily: fonts.semibold },
      tabBarActiveTintColor: colors.text.onBrand,
      tabBarInactiveTintColor: colors.text.secondary,
      tabBarActiveBackgroundColor: colors.brand.forest,
      tabBarStyle: {
        position: "absolute",
        marginHorizontal: 20,
        bottom: Math.max(insets.bottom - 4, 12),
        left: 0,
        right: 0,
        height: 64,
        paddingTop: 6, paddingBottom: 6, paddingHorizontal: 6,
        borderRadius: 32,
        borderTopWidth: 0,
        backgroundColor: colors.glass.fill,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.85)",
        elevation: 8,
        shadowColor: "#29210A",
        shadowOpacity: 0.12,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 10 },
      },
      tabBarBackground: () => (
        <BlurView
          intensity={60}
          tint="light"
          style={[StyleSheet.absoluteFill, { borderRadius: 32, overflow: "hidden" }]}
        />
      ),
      tabBarItemStyle: { borderRadius: 26, height: 52, overflow: "hidden" },
      tabBarIcon: ({ color }) => { const Icon = tabIcons[route.name as keyof typeof tabIcons]; return Icon ? <Icon color={color as string} size={22} /> : null; },
      tabBarLabelStyle: { ...typography.caption, marginBottom: 5 },
      tabBarLabelPosition: "below-icon",
    })}>
      <Tabs.Screen name="index" options={{ title: "Home", headerShown: false }} />
      <Tabs.Screen name="discover" options={{ title: "Discover", headerShown: false }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", headerShown: false }} />
    </Tabs>
  );
}
