import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { BlurView } from "expo-blur";
import { BackChevronIcon } from "../components/TabIcon";
import {
  useFonts,
  HostGrotesk_400Regular,
  HostGrotesk_500Medium,
  HostGrotesk_600SemiBold,
} from "@expo-google-fonts/host-grotesk";
import { colors } from "../theme/colors";
import { fonts } from "../theme/typography";
import { TourProvider, useTourContext } from "../tour/TourContext";
import { TourOverlay } from "../tour/TourOverlay";
import { hasCompletedTour } from "../tour/tourStorage";
import { homeGardens, useHomeData } from "../data/homeGardens";

void SplashScreen.preventAutoHideAsync().catch(console.warn);

export const unstable_settings = { anchor: "(tabs)" };

// Glass pill back button — white chevron on frosted glass, looks great on dark green header
function GlassBackButton() {
  return (
    <Pressable
      onPress={() => router.back()}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      style={styles.backOuter}
    >
      <View style={styles.backInner}>
        <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.glass.fill }]} />
        <BackChevronIcon color={colors.text.onBrand} size={20} />
      </View>
    </Pressable>
  );
}

// Checks AsyncStorage once after fonts load and starts the tour if unseen.
function TourStarter() {
  const { startTour } = useTourContext();
  const data = useHomeData();

  useEffect(() => {
    const gardenId = data.joinedIds[0] ?? homeGardens[0]?.id ?? "";
    hasCompletedTour().then((done) => {
      if (!done) startTour(gardenId);
    });
  // Run once on mount only.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

// Wraps the Stack so it can read tour state via context.
function AppStack() {
  const { isActive } = useTourContext();
  return (
    <Stack
      screenOptions={{
        // Dark green header — same as home screen band
        headerStyle: { backgroundColor: colors.brand.forest },
        headerTintColor: colors.text.onBrand,
        headerTitleStyle: { fontFamily: fonts.semibold, color: colors.text.onBrand },
        contentStyle: { backgroundColor: colors.bg.page },
        headerShadowVisible: false,
        headerLeft: ({ canGoBack }) =>
          canGoBack ? <GlassBackButton /> : null,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="activity" options={{ headerShown: false }} />
      <Stack.Screen name="gardens" options={{ title: "Your gardens" }} />
      {/* Disable swipe-back while the tour is active so users can't accidentally exit. */}
      <Stack.Screen
        name="garden/[gardenId]"
        options={{ headerShown: false, gestureEnabled: !isActive }}
      />
      <Stack.Screen name="seedtray/[gardenId]" options={{ headerShown: false }} />
      <Stack.Screen name="collection/[gardenId]" options={{ title: "Collection" }} />
      <Stack.Screen name="poll/[pollId]" options={{ headerShown: false }} />
      <Stack.Screen name="discussion/[discussionId]" options={{ headerShown: false }} />
    </Stack>
  );
}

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
    <TourProvider>
      {/* Headless: fires first-launch check after fonts are ready. */}
      <TourStarter />
      <StatusBar style="light" />
      <AppStack />
      {/* Rendered after AppStack so it sits above all navigation screens in z-order. */}
      <TourOverlay />
    </TourProvider>
  );
}

const styles = StyleSheet.create({
  backOuter: {
    marginLeft: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  backInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
});
