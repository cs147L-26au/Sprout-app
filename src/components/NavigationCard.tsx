import { AppText } from "./AppText";
import { colors, typography, radius } from "../theme";
import { Link, type Href } from "expo-router";
import { Pressable, StyleSheet, } from "react-native";

type Props = { href: Href; title: string; description?: string };

export function NavigationCard({ href, title, description }: Props) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" style={({ pressed }) => [
        styles.card, pressed && styles.pressed,
      ]}>
        <AppText style={styles.title}>{title}</AppText>
        {description ? <AppText style={styles.description}>{description}</AppText> : null}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.bg.card, borderRadius: radius.card, padding: 20, gap: 8, minHeight: 52 },
  pressed: { opacity: 0.65 },
  title: { color: colors.text.primary, ...typography.heading },
  description: { color: colors.text.secondary, ...typography.small },
});
