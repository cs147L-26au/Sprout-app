import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Modal, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, metrics, motion, radius, shadows, space } from "../theme";

export function FadeOverlay({ visible, onClose, children }: {
  visible: boolean; onClose: () => void; children: ReactNode;
}) {
  const [mounted, setMounted] = useState(visible);
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (visible && !mounted) { setMounted(true); return; }
    if (!mounted) return;
    const animation = Animated.timing(fade, {
      toValue: visible ? 1 : 0, duration: motion.popup,
      easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    animation.start(({ finished }) => { if (finished && !visible) setMounted(false); });
    return () => animation.stop();
  }, [visible, mounted, fade]);
  return <Modal visible={mounted} transparent animationType="none" statusBarTranslucent
    navigationBarTranslucent onRequestClose={onClose}>
    <Animated.View style={[styles.overlay, { opacity: fade }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close popup" onPress={onClose}
        style={[StyleSheet.absoluteFill, styles.scrim]} />
      {children}
    </Animated.View>
  </Modal>;
}

export function FloatingPopup({ visible, onClose, children }: {
  visible: boolean; onClose: () => void; children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return <FadeOverlay visible={visible} onClose={onClose}>
    <View accessibilityViewIsModal onAccessibilityEscape={onClose} style={[styles.popup, {
      maxHeight: height - insets.top - metrics.popupInset * 2,
      paddingBottom: Math.max(space.screen, insets.bottom - metrics.popupInset),
    }]}>{children}</View>
  </FadeOverlay>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, minWidth: 0, justifyContent: "flex-end", padding: metrics.popupInset },
  scrim: { backgroundColor: colors.overlay.scrim },
  popup: { backgroundColor: colors.bg.card, borderRadius: radius.popup, padding: space.screen,
    gap: space.lg, ...shadows.popup },
});
