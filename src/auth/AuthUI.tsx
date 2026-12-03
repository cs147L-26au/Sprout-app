import { AppText, AppTextInput } from "../components/AppText";
import { BackButton } from "../components/BackButton";
import { colors, typography, radius, space } from "../theme";
import { useState, type ComponentRef, type Ref } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View, type TextInputProps } from "react-native";
import { SvgUri } from 'react-native-svg';

// Original 180 × 180 export from Final Design System → App icon / Cream.
const sproutUri = Image.resolveAssetSource(require('../../assets/brand/sprout.svg'))!.uri;

export function SproutBrand() {
  return <View accessible accessibilityRole="image" accessibilityLabel="Sprout" style={styles.brand}>
    <View style={styles.brandClip}><SvgUri uri={sproutUri} /></View>
  </View>;
}

export function AuthButton({ label, onPress, disabled = false, busy = false, secondary = false }: {
  label: string; onPress: () => void; disabled?: boolean; busy?: boolean; secondary?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={onPress}
    style={({ pressed }) => [styles.button, secondary && styles.secondary, disabled && styles.disabled, pressed && styles.pressed]}>
    {busy && <ActivityIndicator color={secondary ? colors.text.accent : colors.text.onBrand} />}
    <AppText style={[styles.buttonText, secondary && styles.secondaryText, disabled && styles.disabledText]}>{label}</AppText>
  </Pressable>;
}

export function AuthBack({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  return <BackButton onPress={onPress} disabled={disabled} />;
}

export function AuthField({ label, hint, error, password, ref, ...props }: TextInputProps & {
  label: string; hint?: string; error?: string; password?: boolean; ref?: Ref<ComponentRef<typeof AppTextInput>>;
}) {
  const [revealed, setRevealed] = useState(false);
  const [focused, setFocused] = useState(false);
  return <View style={styles.field}>
    <AppText style={styles.label}>{label}</AppText>
    <View style={[styles.inputBox, focused && styles.focused, !!error && styles.invalid]}>
      <AppTextInput {...props} ref={ref} accessibilityLabel={label} accessibilityHint={error || hint}
        placeholderTextColor={colors.text.tertiary} selectionColor={colors.brand.forest}
        secureTextEntry={!!password && !revealed} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={styles.input} />
      {password && <Pressable accessibilityRole="button" accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
        disabled={props.editable === false} onPress={() => setRevealed(value => !value)} style={styles.reveal}>
        <AppText style={styles.revealText}>{revealed ? 'Hide' : 'Show'}</AppText>
      </Pressable>}
    </View>
    {!!(error || hint) && <AppText accessibilityRole={error ? 'alert' : undefined}
      style={[styles.hint, !!error && styles.error]}>{error || hint}</AppText>}
  </View>;
}

export function AuthError({ message }: { message: string | null }) {
  return message ? <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{message}</AppText> : null;
}

const styles = StyleSheet.create({
  brand: { width: 180, height: 180, borderRadius: radius.brandMark, backgroundColor: colors.bg.page,
    shadowColor: colors.text.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 16, elevation: 4 },
  brandClip: { width: 180, height: 180, borderRadius: radius.brandMark, overflow: 'hidden' },
  button: { minHeight: 52, paddingHorizontal: space.screen, paddingVertical: space.lg,
    borderRadius: radius.card, backgroundColor: colors.action.primary, flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center' },
  buttonText: { ...typography.button, color: colors.text.onBrand, textAlign: 'center' },
  secondary: { backgroundColor: colors.bg.inset },
  secondaryText: { color: colors.text.primary },
  disabled: { backgroundColor: colors.bg.inset },
  disabledText: { color: colors.text.tertiary },
  pressed: { opacity: 0.7 },
  field: { gap: space.sm },
  label: { ...typography.smallStrong, color: colors.text.primary },
  inputBox: { minHeight: 52, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg.card,
    borderRadius: radius.card, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  input: { ...typography.body, color: colors.text.primary, flex: 1, minWidth: 0, minHeight: 50,
    paddingHorizontal: 14, paddingVertical: space.md },
  focused: { borderColor: colors.brand.forest },
  invalid: { borderColor: colors.state.destructive },
  reveal: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.md },
  revealText: { ...typography.smallStrong, color: colors.text.accent },
  hint: { ...typography.small, color: colors.text.secondary },
  error: { ...typography.small, color: colors.state.destructive },
});
