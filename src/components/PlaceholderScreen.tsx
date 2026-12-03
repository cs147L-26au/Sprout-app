import { AppText } from "./AppText";
import { colors, typography } from "../theme";
import type { PropsWithChildren } from "react";
import { ScrollView, StyleSheet, } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Props = PropsWithChildren<{ title: string; description: string }>;

export function PlaceholderScreen({ title, description, children }: Props) {
  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText accessibilityRole="header" style={styles.title}>{title}</AppText>
        <AppText style={styles.description}>{description}</AppText>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minWidth: 0, backgroundColor: colors.bg.page },
  content: { padding: 20, gap: 16, paddingBottom: 32 },
  title: { ...typography.display, color: colors.text.primary },
  description: { ...typography.body, color: colors.text.secondary },
});
