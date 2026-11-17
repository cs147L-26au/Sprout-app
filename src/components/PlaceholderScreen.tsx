import type { PropsWithChildren } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

type Props = PropsWithChildren<{ title: string; description: string }>;

export function PlaceholderScreen({ title, description, children }: Props) {
  return (
    <SafeAreaView style={styles.screen} edges={["left", "right", "bottom"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg.page },
  content: { padding: 20, gap: 16, paddingBottom: 32 },
  title: { ...typography.display, color: colors.text.primary },
  description: { ...typography.body, color: colors.text.secondary },
});
