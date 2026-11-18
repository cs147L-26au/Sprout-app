import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import {
  useFonts,
  HostGrotesk_400Regular,
  HostGrotesk_500Medium,
  HostGrotesk_600SemiBold,
} from "@expo-google-fonts/host-grotesk";
import { colors } from "../theme/colors";
import { fonts } from "../theme/typography";

// Runtime loading works in Expo Go and bundles the installed font assets.
void SplashScreen.preventAutoHideAsync().catch(console.warn);

export const unstable_settings = { anchor: "(tabs)" };

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    HostGrotesk_400Regular,
    HostGrotesk_500Medium,
    HostGrotesk_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync().catch(console.warn);
    }
  }, [fontsLoaded, fontError]);

  if (fontError) throw fontError;
  if (!fontsLoaded) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{
        headerStyle: { backgroundColor: colors.bg.page },
        headerTintColor: colors.text.primary,
        headerTitleStyle: { fontFamily: fonts.semibold },
        contentStyle: { backgroundColor: colors.bg.page },
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="gardens" options={{ title: "Your gardens" }} />
        <Stack.Screen name="garden/[gardenId]" options={{ title: "Garden" }} />
        <Stack.Screen name="poll/[pollId]" options={{ title: "Poll" }} />
        <Stack.Screen name="discussion/[discussionId]" options={{ title: "Discussion" }} />
      </Stack>
    </>
  );
}
