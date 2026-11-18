import { Tabs } from "expo-router";
import { Image, StyleSheet } from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../theme/colors";
import { typography, fonts } from "../../theme/typography";

const icons = {
  index: require("../../../assets/icons/home.png"),
  discover: require("../../../assets/icons/discover.png"),
  profile: require("../../../assets/icons/profile.png"),
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs screenOptions={({ route }) => ({
      headerStyle: { backgroundColor: colors.bg.page },
      headerTintColor: colors.text.primary,
      headerTitleStyle: { fontFamily: fonts.semibold },
      tabBarActiveTintColor: colors.text.onBrand,
      tabBarInactiveTintColor: colors.text.primary,
      tabBarActiveBackgroundColor: colors.brand.forest,
      tabBarStyle: {
        position: "absolute", left: 20, right: 20, bottom: Math.max(insets.bottom - 10, 16),
        height: 64, paddingTop: 6, paddingBottom: 6, paddingHorizontal: 6,
        borderRadius: 32, borderTopWidth: 0, backgroundColor: colors.glass.fill,
        elevation: 4, shadowColor: colors.text.primary, shadowOpacity: 0.08,
        shadowRadius: 12, shadowOffset: { width: 0, height: 6 },
      },
      tabBarBackground: () => <BlurView intensity={35} tint="light" style={[StyleSheet.absoluteFill, { borderRadius: 32, overflow: "hidden" }]} />,
      tabBarItemStyle: { borderRadius: 26, height: 52 },
      tabBarIcon: ({ color }) => <Image source={icons[route.name as keyof typeof icons]} style={{ width: 22, height: 22, tintColor: color }} />,
      tabBarLabelStyle: { ...typography.caption, marginBottom: 5 },
      tabBarLabelPosition: "below-icon",
    })}>
      <Tabs.Screen name="index" options={{ title: "Home", headerShown: false }} />
      <Tabs.Screen name="discover" options={{ title: "Discover" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
