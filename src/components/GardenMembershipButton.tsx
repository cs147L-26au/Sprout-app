import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, StyleSheet, Switch, View, useWindowDimensions } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { homeActions, useHomeData } from "../data/homeGardens";
import { colors, metrics, radius, shadows, space, typography } from "../theme";
import { AppText } from "./AppText";
import { FadeOverlay } from "./FloatingPopup";
import { BellIcon } from "./TabIcon";

export function GardenMembershipButton({ gardenId, onBrand = false }: { gardenId: string; onBrand?: boolean }) {
  const data = useHomeData();
  const joined = data.joinedIds.includes(gardenId);
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const [menu, setMenu] = useState<"closed" | "menu" | "leave">("closed");
  const [notifications, setNotifications] = useState(true);
  const [anchor, setAnchor] = useState<{ top: number; right: number }>({ top: 0, right: space.screen });
  const button = useRef<ComponentRef<typeof View>>(null);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const preferenceKey = `sprout:notifications:${data.currentUserId}:${gardenId}`;
  const name = data.gardens.find(g => g.id === gardenId)?.name ?? "this garden";
  const displayedJoined = optimistic ?? joined;

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(preferenceKey).then(value => { if (active) setNotifications(value !== "off"); }).catch(() => {});
    return () => { active = false; };
  }, [preferenceKey]);

  async function toggleMembership() {
    setOptimistic(!joined);
    try { await homeActions.toggleMembership(gardenId); }
    finally { setOptimistic(null); }
  }
  function openMenu() {
    button.current?.measureInWindow((x, y, w, h) => {
      setAnchor({ top: Math.max(insets.top, Math.min(y + h + space.sm, height - insets.bottom - space.section * 4)),
        right: Math.max(metrics.popupInset, width - x - w) });
      setMenu("menu");
    });
  }
  return <>
    <Pressable ref={button} accessibilityRole="button" accessibilityLabel={displayedJoined ? "Joined" : "Join garden"}
      accessibilityHint={displayedJoined ? "Open notification and membership options" : undefined}
      accessibilityState={{ busy: optimistic !== null, expanded: menu !== "closed" }} disabled={optimistic !== null}
      onPress={displayedJoined ? openMenu : () => { void toggleMembership(); }}
      style={[styles.button, displayedJoined && styles.joined, onBrand && styles.onBrand]}>
      <AppText style={[styles.label, displayedJoined && styles.joinedLabel, onBrand && styles.onBrandLabel]}>
        {displayedJoined ? "Joined" : "Join"}
      </AppText>
    </Pressable>
    <FadeOverlay visible={menu !== "closed"} onClose={() => setMenu("closed")}>
      {menu === "leave" ? <View accessibilityViewIsModal style={styles.confirm}>
        <AppText accessibilityRole="header" style={styles.title}>Leave {name}?</AppText>
        <AppText>You can join again any time.</AppText>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={() => setMenu("closed")} style={styles.cancel}>
            <AppText style={styles.actionLabel}>Cancel</AppText>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => { setMenu("closed"); void toggleMembership(); }} style={styles.leaveButton}>
            <AppText style={styles.leaveButtonLabel}>Leave garden</AppText>
          </Pressable>
        </View>
      </View> : <View accessibilityViewIsModal onAccessibilityEscape={() => setMenu("closed")}
        style={[styles.menu, { top: anchor.top, right: anchor.right, maxWidth: width - metrics.popupInset * 2 }]}>
        <View style={styles.menuRow}>
          <BellIcon size={metrics.smallButtonHeight - space.lg} color={colors.text.primary} />
          <AppText style={styles.menuLabel}>Notifications</AppText>
          <Switch accessibilityLabel={`Notifications for ${name}`} value={notifications}
            trackColor={{ false: colors.border, true: colors.state.positive }} thumbColor={colors.bg.card}
            onValueChange={value => { setNotifications(value); void AsyncStorage.setItem(preferenceKey, value ? "on" : "off").catch(() => {}); }} />
        </View>
        <View style={styles.separator} />
        <Pressable accessibilityRole="button" onPress={() => setMenu("leave")} style={styles.menuRow}>
          <AppText style={styles.destructive}>Leave garden</AppText>
        </Pressable>
      </View>}
    </FadeOverlay>
  </>;
}
const styles = StyleSheet.create({
  button: { minHeight: metrics.smallButtonHeight, borderRadius: radius.inner, paddingHorizontal: space.md,
    paddingVertical: space.sm, backgroundColor: colors.action.primary, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  joined: { backgroundColor: colors.state.positiveBg, ...shadows.joined },
  onBrand: { backgroundColor: colors.bg.card },
  label: { ...typography.smallStrong, color: colors.text.onBrand },
  joinedLabel: { color: colors.state.positive },
  onBrandLabel: { color: colors.text.accent },
  menu: { position: "absolute", minWidth: metrics.menuWidth, backgroundColor: colors.bg.card,
    borderRadius: radius.sheet, ...shadows.popup },
  menuRow: { flexDirection: "row", alignItems: "center", padding: space.md, gap: space.sm, minHeight: metrics.buttonHeight },
  menuLabel: { ...typography.body, flex: 1, minWidth: 0 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.separator },
  destructive: { ...typography.body, color: colors.state.destructive },
  confirm: { borderRadius: radius.popup, backgroundColor: colors.bg.card, padding: space.screen, gap: space.lg },
  title: { ...typography.titleSmall, color: colors.text.primary },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  cancel: { minHeight: metrics.buttonHeight, flexGrow: 1, padding: space.lg, borderRadius: radius.card, backgroundColor: colors.bg.inset, alignItems: "center" },
  leaveButton: { minHeight: metrics.buttonHeight, flexGrow: 1, padding: space.lg, borderRadius: radius.card, backgroundColor: colors.state.destructive, alignItems: "center" },
  actionLabel: { ...typography.button },
  leaveButtonLabel: { ...typography.button, color: colors.text.onBrand },
});
