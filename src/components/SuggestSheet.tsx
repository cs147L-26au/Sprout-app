import { AppText, AppTextInput } from "./AppText";
import { colors, typography, radius } from "../theme";
import { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { CloseIcon } from "./TabIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  visible: boolean;
  gardenName: string;
  userInitials: string;
  userName: string;
  onClose: () => void;
  onSend: (text: string) => Promise<boolean>;
};

export function SuggestSheet({ visible, gardenName, userInitials, userName, onClose, onSend }: Props) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const canSend = !sending && text.trim().length > 0;

  const handleSend = async () => {
    if (!canSend) return;
    const trimmed = text.trim();
    setSending(true);
    setError(false);
    try {
      if (await onSend(trimmed)) setText("");
      else setError(true);
    } catch { setError(true); }
    finally { setSending(false); }
  };

  const handleClose = () => {
    if (sending) return;
    setError(false);
    setText("");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close" onPress={handleClose} />

          <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
            {/* Grabber */}
            <View style={styles.grabber} />

            {/* Header */}
            <View style={styles.header}>
              <Pressable
                onPress={handleClose}
                style={styles.closeBtn}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={8}
              >
                <CloseIcon color={colors.text.primary} size={16} />
              </Pressable>
              <AppText style={styles.headerTitle}>Suggest an idea</AppText>
              <Pressable
                onPress={handleSend}
                disabled={!canSend}
                style={canSend ? styles.sendBtnActive : styles.sendBtn}
                accessibilityRole="button"
                accessibilityLabel="Send"
                accessibilityState={{ disabled: !canSend }}
              >
                <AppText style={canSend ? styles.sendLabelActive : styles.sendLabel}>{sending ? "Sending…" : "Send"}</AppText>
              </Pressable>
            </View>

            {error && <AppText accessibilityRole="alert">Could not send your idea. Please try again.</AppText>}
            {/* Context */}
            <AppText style={[styles.contextText, { marginTop: 12 }]}>
              Goes to <AppText style={styles.contextBold}>{gardenName}</AppText>'s seed tray. The owner decides which seeds to plant.
            </AppText>

            {/* Text box */}
            <View style={[styles.textBox, { marginTop: 12 }]}>
              <View style={styles.avatar}>
                <AppText style={styles.initials}>{userInitials}</AppText>
              </View>
              <View style={styles.fieldCol}>
                <AppText style={styles.userName}>{userName}</AppText>
                <AppTextInput
                  style={styles.input}
                  placeholder={`What should ${gardenName} try?`}
                  placeholderTextColor={colors.text.tertiary}
                  editable={!sending}
                  value={text}
                  onChangeText={setText}
                  multiline
                  maxLength={280}
                />
              </View>
            </View>

            {/* Footer note */}
            <AppText style={[styles.footer, { marginTop: 12 }]}>
              Your name shows on your seed. You can edit or delete it while it's in the tray.
            </AppText>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  backdrop: {
    flex: 1, minWidth: 0,
    backgroundColor: colors.overlay.scrim,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.bg.card,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.separator,
    alignSelf: "center",
    marginBottom: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.card,
    backgroundColor: colors.bg.inset,
    alignItems: "center",
    justifyContent: "center",
  },
headerTitle: { ...typography.heading, color: colors.text.primary },
  sendBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.card,
  },
  sendBtnActive: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.card,
    backgroundColor: colors.brand.forest,
  },
  sendLabel: { ...typography.smallStrong, color: colors.text.tertiary },
  sendLabelActive: { ...typography.smallStrong, color: colors.bg.card },
  contextText: { ...typography.small, color: colors.text.secondary, lineHeight: typography.body.lineHeight },
  contextBold: { ...typography.smallStrong, color: colors.text.secondary },
  textBox: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: radius.card,
    backgroundColor: colors.state.positiveBg,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    marginTop: 2,
  },
  initials: { ...typography.caption, color: colors.state.positive },
  fieldCol: { flex: 1, minWidth: 0 },
  userName: { ...typography.smallStrong, color: colors.text.primary, marginBottom: 4 },
  input: {
    ...typography.body,
    color: colors.text.primary,
    minHeight: 44,
    paddingTop: 2,
    paddingBottom: 4,
  },
  footer: { ...typography.small, color: colors.text.tertiary, lineHeight: typography.small.lineHeight },
});
