import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { plantSvg } from "../data/plantSvg";
import { colors } from "../theme/colors";
import { typography } from "../theme/typography";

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
            <Text style={styles.title}>Seed sent to {gardenName}</Text>
            <Text style={styles.body}>
              It's in the seed tray now. If {gardenName} plants it, you'll get a notification and people can start watering and replying.
            </Text>
          </View>

          {/* Buttons */}
          <View style={styles.buttons}>
            <Pressable
              onPress={onViewTray}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={styles.secondaryLabel}>View seed tray</Text>
            </Pressable>
            <Pressable
              onPress={onDone}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={styles.primaryLabel}>Done</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay.scrim,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: colors.bg.card,
    borderRadius: 24,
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
    borderRadius: 16,
  },
  copy: { gap: 8, alignItems: "center" },
  title: { ...typography.title, color: colors.text.primary, textAlign: "center" },
  body: { ...typography.body, color: colors.text.secondary, textAlign: "center", lineHeight: 22 },
  buttons: { flexDirection: "row", gap: 12, width: "100%" },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.bg.inset,
    alignItems: "center",
  },
  primaryBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.brand.forest,
    alignItems: "center",
  },
  secondaryLabel: { ...typography.bodyStrong, color: colors.text.primary },
  primaryLabel: { ...typography.bodyStrong, color: colors.text.inverse },
  pressed: { opacity: 0.65 },
});
