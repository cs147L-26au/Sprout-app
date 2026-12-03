import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { colors, metrics, opacity, radius, space, typography } from "../theme";
import { AppText } from "./AppText";

export function Button({ label, onPress, disabled, style }: {
  label: string; onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, disabled && styles.disabled, pressed && styles.pressed, style]}>
    <AppText style={styles.label}>{label}</AppText>
  </Pressable>;
}
const styles = StyleSheet.create({
  button: { minHeight: metrics.buttonHeight, paddingVertical: space.lg, paddingHorizontal: space.screen,
    borderRadius: radius.card, backgroundColor: colors.action.primary, alignItems: "center", justifyContent: "center" },
  label: { ...typography.button, color: colors.text.onBrand, textAlign: "center" },
  disabled: { opacity: opacity.disabled },
  pressed: { opacity: opacity.pressed },
});
