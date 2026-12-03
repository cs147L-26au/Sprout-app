import { useState, type ComponentRef, type Ref } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SvgUri } from 'react-native-svg';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { radius, space } from '../theme/layout';

// Original 180 × 180 export from Final Design System → App icon / Cream.
const sproutUri = Image.resolveAssetSource(require('../../assets/brand/sprout.svg'))!.uri;
const backUri = Image.resolveAssetSource(require('../../assets/icons/auth-back.svg'))!.uri;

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
    <Text style={[styles.buttonText, secondary && styles.secondaryText, disabled && styles.disabledText]}>{label}</Text>
  </Pressable>;
}

export function AuthBack({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel="Go back" disabled={disabled} onPress={onPress}
    hitSlop={4} style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
    <View style={styles.backIcon}><SvgUri uri={backUri} /></View>
  </Pressable>;
}

export function AuthField({ label, hint, error, password, ref, ...props }: TextInputProps & {
  label: string; hint?: string; error?: string; password?: boolean; ref?: Ref<ComponentRef<typeof TextInput>>;
}) {
  const [revealed, setRevealed] = useState(false);
  const [focused, setFocused] = useState(false);
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={[styles.inputBox, focused && styles.focused, !!error && styles.invalid]}>
      <TextInput {...props} ref={ref} accessibilityLabel={label} accessibilityHint={error || hint}
        placeholderTextColor={colors.text.tertiary} selectionColor={colors.brand.forest}
        secureTextEntry={!!password && !revealed} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={styles.input} />
      {password && <Pressable accessibilityRole="button" accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
        disabled={props.editable === false} onPress={() => setRevealed(value => !value)} style={styles.reveal}>
        <Text style={styles.revealText}>{revealed ? 'Hide' : 'Show'}</Text>
      </Pressable>}
    </View>
    {!!(error || hint) && <Text accessibilityRole={error ? 'alert' : undefined}
      style={[styles.hint, !!error && styles.error]}>{error || hint}</Text>}
  </View>;
}

export function AuthError({ message }: { message: string | null }) {
  return message ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{message}</Text> : null;
}

const styles = StyleSheet.create({
  brand: { width: 180, height: 180, borderRadius: 40, backgroundColor: colors.bg.page,
    shadowColor: colors.text.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 16, elevation: 4 },
  brandClip: { width: 180, height: 180, borderRadius: 40, overflow: 'hidden' },
  button: { minHeight: 52, paddingHorizontal: space.screen, paddingVertical: space.lg,
    borderRadius: radius.card, backgroundColor: colors.action.primary, flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center' },
  buttonText: { ...typography.button, color: colors.text.onBrand, textAlign: 'center' },
  secondary: { backgroundColor: colors.bg.inset },
  secondaryText: { color: colors.text.primary },
  disabled: { backgroundColor: colors.bg.inset },
  disabledText: { color: colors.text.tertiary },
  pressed: { opacity: 0.7 },
  back: { height: 40, width: 40, borderRadius: radius.full, backgroundColor: colors.glass.fill, alignItems: 'center', justifyContent: 'center' },
  backIcon: { width: 24, height: 24 },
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
