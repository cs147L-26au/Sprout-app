import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { colors, iconSize, metrics, radius, space } from "../theme";
import { BackChevronIcon } from "./TabIcon";

export function BackButton({ onPress, disabled, style }: {
  onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return <Pressable onPress={onPress} disabled={disabled} hitSlop={space.sm}
    accessibilityRole="button" accessibilityLabel="Go back" style={[styles.button, style]}>
    <BackChevronIcon color={colors.text.primary} size={iconSize.navigation} />
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { width: metrics.glassButton, height: metrics.glassButton,
    backgroundColor: colors.glass.fill, borderRadius: radius.full, overflow: "hidden",
    alignItems: "center", justifyContent: "center" },
});
