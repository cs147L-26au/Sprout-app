import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "../theme/colors";

export const unstable_settings = { anchor: "(tabs)" };

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{
        headerStyle: { backgroundColor: colors.page },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.page },
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="garden/[gardenId]" options={{ title: "Garden" }} />
        <Stack.Screen name="poll/[pollId]" options={{ title: "Poll" }} />
        <Stack.Screen name="discussion/[discussionId]" options={{ title: "Discussion" }} />
      </Stack>
    </>
  );
}
