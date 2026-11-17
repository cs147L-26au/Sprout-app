import { Link, type Href } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";
import { colors } from "../theme/colors";

type Props = { href: Href; title: string; description?: string };

export function NavigationCard({ href, title, description }: Props) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" style={({ pressed }) => [
        styles.card, pressed && styles.pressed,
      ]}>
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 20, gap: 8, minHeight: 52 },
  pressed: { opacity: 0.65 },
  title: { color: colors.text, fontSize: 17, fontWeight: "600" },
  description: { color: colors.secondary, fontSize: 14, lineHeight: 20 },
});
