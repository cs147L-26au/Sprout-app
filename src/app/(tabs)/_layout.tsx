import { Tabs } from "expo-router";
import { colors } from "../../theme/colors";

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: colors.page },
      headerTintColor: colors.text,
      tabBarActiveTintColor: colors.text,
      tabBarInactiveTintColor: colors.secondary,
      tabBarStyle: { backgroundColor: colors.card },
      tabBarIconStyle: { display: "none" },
      tabBarLabelStyle: { fontSize: 14, fontWeight: "600" },
    }}>
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="discover" options={{ title: "Discover" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
