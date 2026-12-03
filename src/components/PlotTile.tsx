import { Pressable, StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { colors, opacity, radius, spriteGeometry } from "../theme";

export function PlotTile({ square, xml, label, onPress }: {
  square: number; xml?: string; label: string; onPress?: () => void;
}) {
  const sprite = spriteGeometry(square);
  const art = xml ? <SvgXml xml={xml} width={sprite.width} height={sprite.height} pointerEvents="none" /> : null;
  const style = [styles.tile, !xml && styles.empty, { width: square, height: square }];
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [...style, pressed && styles.pressed]}>{art}</Pressable>
    : <View accessible accessibilityRole="image" accessibilityLabel={label} style={style}>{art}</View>;
}

const styles = StyleSheet.create({
  tile: { backgroundColor: colors.bg.inset, borderRadius: radius.inner, alignItems: "center", justifyContent: "center" },
  empty: { backgroundColor: colors.bg.plotEmpty },
  pressed: { opacity: opacity.pressed },
});
