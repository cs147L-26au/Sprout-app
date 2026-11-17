import { Tabs } from "expo-router";
import { colors } from "../../theme/colors";
import { typography, fonts } from "../../theme/typography";

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: colors.bg.page },
      headerTintColor: colors.text.primary,
      headerTitleStyle: { fontFamily: fonts.semibold },
      tabBarActiveTintColor: colors.text.primary,
      tabBarInactiveTintColor: colors.text.secondary,
      tabBarStyle: { backgroundColor: colors.bg.card },
      tabBarIconStyle: { display: "none" },
      tabBarLabelStyle: typography.caption,
    }}>
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="discover" options={{ title: "Discover" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
