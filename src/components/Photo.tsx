import type { ReactNode } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import { colors } from "../theme";

/** The frame owns layout; bundled image dimensions must never size the card. */
export function Photo({ source, style, children }: {
  source?: ImageSourcePropType;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  return <View style={[styles.frame, style]}>
    {source && <Image source={source} accessible={false} resizeMode="cover" style={styles.image} />}
    {children}
  </View>;
}

const styles = StyleSheet.create({
  frame: { backgroundColor: colors.bg.inset, overflow: "hidden", flexShrink: 0 },
  // Explicitly override the width AND height inferred from a bundled source.
  image: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
});
