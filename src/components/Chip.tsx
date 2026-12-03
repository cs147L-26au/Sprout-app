import { Pressable, StyleSheet } from "react-native";
import { colors, radius, space } from "../theme";
import { typography } from "../theme";
import { AppText } from "./AppText";

export function Chip({ label, selected, onPress, onBrand = false }: { label: string; selected: boolean; onPress: () => void; onBrand?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={[styles.chip, selected && styles.selected, onBrand && (selected ? styles.brandSelected : styles.brand)]}>
    <AppText style={[styles.label, selected && styles.selectedLabel, onBrand && (selected ? styles.brandSelectedLabel : styles.brandLabel)]}>{label}</AppText>
  </Pressable>;
}
const styles = StyleSheet.create({
  chip: { paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.inner, backgroundColor: colors.bg.card },
  selected: { backgroundColor: colors.action.primary },
  label: { ...typography.smallStrong, color: colors.text.primary },
  selectedLabel: { color: colors.text.onBrand },
  brand: { backgroundColor: colors.glass.subtle },
  brandSelected: { backgroundColor: colors.bg.card },
  brandLabel: { color: colors.text.onBrand },
  brandSelectedLabel: { color: colors.text.accent },
});
