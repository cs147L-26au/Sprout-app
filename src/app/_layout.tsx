import { homeStore, useHomeRequest } from "../data/homeGardens";
import { startSupabaseSessionRefresh } from "../services/supabase";
import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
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

export default function RootLayout() {
  useEffect(startSupabaseSessionRefresh, []);
  const request = useHomeRequest();
  useEffect(() => { void homeStore.load(); }, []);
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

  if (!request.data) return <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 16 }}>
    {request.loading ? <ActivityIndicator accessibilityLabel="Loading gardens" /> : <>
      <Text accessibilityRole="alert">{request.error ?? "Unable to load gardens."}</Text>
      <Pressable accessibilityRole="button" onPress={() => homeStore.load()}><Text>Try again</Text></Pressable>
    </>}
  </View>;

  return (
    <>
      <StatusBar style="light" />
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
        <Stack.Screen name="garden/[gardenId]" options={{ headerShown: false }} />
        <Stack.Screen name="seedtray/[gardenId]" options={{ headerShown: false }} />
        <Stack.Screen name="collection/[gardenId]" options={{ title: "Collection" }} />
        <Stack.Screen name="poll/[pollId]" options={{ headerShown: false }} />
        <Stack.Screen name="discussion/[discussionId]" options={{ headerShown: false }} />
      </Stack>
      {request.pending && <View pointerEvents="auto" style={[StyleSheet.absoluteFill, { backgroundColor: "#00000010", alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator accessibilityLabel="Saving changes" />
      </View>}
      {request.error && <View accessibilityRole="alert" style={{ position: "absolute", top: 60, left: 20, right: 20, padding: 16, borderRadius: 12, backgroundColor: "#fff0ed" }}>
        <Text>{request.error} Your changes were not saved. Please try again.</Text>
        <Pressable accessibilityRole="button" onPress={homeStore.dismissError}><Text>Dismiss</Text></Pressable>
      </View>}
    </>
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
