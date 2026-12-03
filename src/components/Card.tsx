import { forwardRef, type ComponentRef } from "react";
import { StyleSheet, View, type ViewProps } from "react-native";
import { colors, radius, space } from "../theme";

export const Card = forwardRef<ComponentRef<typeof View>, ViewProps>(function Card({ style, ...props }, ref) {
  return <View {...props} ref={ref} style={[styles.card, style]} />;
});

const styles = StyleSheet.create({
  card: { backgroundColor: colors.bg.card, borderRadius: radius.card, padding: space.lg, gap: space.md },
});
