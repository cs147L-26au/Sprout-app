import { AppText } from "./AppText";
import { colors, typography, radius } from "../theme";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { plantSvg } from "../data/plantSvg";

type Props = {
  visible: boolean;
  gardenName: string;
  onViewTray: () => void;
  onDone: () => void;
};

export function SeedSentAlert({ visible, gardenName, onViewTray, onDone }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDone}>
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal style={styles.card}>
          {/* Plant illustration */}
          <View style={styles.art}>
            <SvgXml xml={plantSvg.budding} width={52} height={64} />
          </View>

          {/* Copy */}
          <View style={styles.copy}>
            <AppText style={styles.title}>Seed sent to {gardenName}</AppText>
            <AppText style={styles.body}>
              It's in the seed tray now. If {gardenName} plants it, you'll get a notification and people can start watering and replying.
            </AppText>
          </View>

          {/* Buttons */}
          <View style={styles.buttons}>
            <Pressable
              onPress={onViewTray}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <AppText style={styles.secondaryLabel}>View seed tray</AppText>
            </Pressable>
            <Pressable
              onPress={onDone}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <AppText style={styles.primaryLabel}>Done</AppText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, minWidth: 0,
    backgroundColor: colors.overlay.scrim,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: colors.bg.card,
    borderRadius: radius.popup,
    padding: 24,
    width: "100%",
    gap: 16,
    alignItems: "center",
  },
  art: {
    width: 72,
    height: 88,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.state.positiveBg,
    borderRadius: radius.card,
  },
  copy: { gap: 8, alignItems: "center" },
  title: { ...typography.title, color: colors.text.primary, textAlign: "center" },
  body: { ...typography.body, color: colors.text.secondary, textAlign: "center", lineHeight: typography.heading.lineHeight },
  buttons: { flexDirection: "row", gap: 12, width: "100%" },
  secondaryBtn: {
    flex: 1, minWidth: 0,
    paddingVertical: 14,
    borderRadius: radius.card,
    backgroundColor: colors.bg.inset,
    alignItems: "center",
  },
  primaryBtn: {
    flex: 1, minWidth: 0,
    paddingVertical: 14,
    borderRadius: radius.card,
    backgroundColor: colors.brand.forest,
    alignItems: "center",
  },
  secondaryLabel: { ...typography.bodyStrong, color: colors.text.primary },
  primaryLabel: { ...typography.bodyStrong, color: colors.text.inverse },
  pressed: { opacity: 0.65 },
});
