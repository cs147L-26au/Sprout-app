import { AppText, AppTextInput } from "../components/AppText";
import { colors, typography, space } from "../theme";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { authService } from '../services/supabase';
import { useAuth } from './AuthContext';
import { AuthBack, AuthButton, AuthError, AuthField, SproutBrand } from './AuthUI';

type Step = 'welcome' | 'email' | 'password' | 'name' | 'login' | 'guest' | 'confirmation';
type FieldErrors = { email?: string; password?: string; name?: string };
const previous: Partial<Record<Step, Step>> = { email: 'welcome', password: 'email', name: 'password', login: 'welcome', guest: 'welcome', confirmation: 'login' };
const headings = {
  email: ['Email', 'Use your email to sign in and keep your garden with you.'],
  password: ['Create password', 'Keep your Sprout account secure.'],
  name: ['Your name', 'Use your real name or the name you want people to see.'],
  login: ['Welcome back', 'Log in to see what’s growing in your community.'],
  guest: ['Keep your guest session?', 'Your gardens and contributions belong to this guest session. Leaving it means you won’t be able to access them again. They won’t transfer to another account.'],
  confirmation: ['Check your email', 'If confirmation is required for this address, follow the link in your email, then return here to log in.'],
} as const;

function emailError(value: string) {
  return value.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? undefined : 'Enter a valid email address.';
}

function requestError(error: unknown) {
  if (typeof error === 'object' && error && 'code' in error) {
    if (error.code === 'invalid_credentials') return 'That email and password don’t match. Please try again.';
    if (error.code === 'email_not_confirmed') return 'Confirm your email before logging in.';
    if (error.code === 'user_already_exists') return 'An account with this email already exists. Log in instead.';
    if (error.code === 'over_request_rate_limit') return 'Too many attempts. Wait a moment and try again.';
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export function AuthFlow() {
  const { session, continueGuest } = useAuth();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('welcome');
  const [destination, setDestination] = useState<'email' | 'login'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const passwordInput = useRef<ComponentRef<typeof AppTextInput>>(null);
  const lastNameInput = useRef<ComponentRef<typeof AppTextInput>>(null);
  const isGuest = !!session?.user.is_anonymous;

  const go = useCallback((next: Step) => {
    Keyboard.dismiss();
    setErrors({});
    setError(null);
    if (next === 'welcome' || next === 'login') setPassword('');
    setStep(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, []);
  const back = useCallback(() => {
    if (submitting.current) return true;
    const next = previous[step];
    if (!next) return false;
    go(next);
    return true;
  }, [go, step]);
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', back);
    return () => listener.remove();
  }, [back]);

  function begin(next: 'email' | 'login') {
    setPassword('');
    setDestination(next);
    go(isGuest ? 'guest' : next);
  }
  async function submit() {
    if (submitting.current) return;
    const nextErrors: FieldErrors = {};
    if (step === 'email' || step === 'login') nextErrors.email = emailError(email);
    if (step === 'password' && password.length < 8) nextErrors.password = 'Use at least 8 characters.';
    if (step === 'login' && !password) nextErrors.password = 'Enter your password.';
    const name = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
    if (step === 'name' && (!firstName.trim() || name.length > 100)) nextErrors.name = 'Enter your first name. Your full name can be up to 100 characters.';
    setErrors(nextErrors);
    setError(null);
    if (Object.values(nextErrors).some(Boolean)) return;
    if (step === 'email') { setEmail(email.trim()); go('password'); return; }
    if (step === 'password') { go('name'); return; }
    submitting.current = true;
    setBusy(true);
    Keyboard.dismiss();
    try {
      if (step === 'guest') {
        await authService.signOut({ discardGuest: true });
        go(destination);
      } else if (step === 'login') {
        await authService.signIn({ email, password });
        setPassword('');
      } else if (step === 'name') {
        const result = await authService.signUp({ email, password, name });
        setPassword('');
        if (result.status === 'confirmation-required') go('confirmation');
      }
    } catch (cause) { setError(requestError(cause)); }
    finally { submitting.current = false; setBusy(false); }
  }

  const editEmail = (value: string) => { setEmail(value); setErrors(value => ({ ...value, email: undefined })); setError(null); };
  const editPassword = (value: string) => { setPassword(value); setErrors(value => ({ ...value, password: undefined })); setError(null); };
  const isWelcome = step === 'welcome';
  const title = isWelcome ? null : headings[step];
  const label = busy ? step === 'login' ? 'Logging in…' : step === 'name' ? 'Creating account…' : 'Leaving guest session…'
    : step === 'login' ? 'Log in' : step === 'name' ? 'Create account' : step === 'guest' ? 'Leave guest and continue' : 'Continue';
  const empty = step === 'email' ? !email.trim() : step === 'password' ? !password : step === 'name' ? !firstName.trim() : step === 'login' ? !email.trim() || !password : false;

  return <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <StatusBar style="dark" />
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      contentContainerStyle={[styles.scroll, { paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.xl }]}>
      <View style={styles.content}>
        {isWelcome ? <>
          <View style={styles.welcomeHero}>
            <SproutBrand />
            <AppText accessibilityRole="header" style={styles.welcomeTitle}>Grow local, together.</AppText>
            <AppText style={styles.welcomeDescription}>Discover places, share feedback, and help your community grow.</AppText>
          </View>
          <View style={styles.welcomeActions}>
            <AuthButton label="Get Started" onPress={() => begin('email')} />
            <Pressable accessibilityRole="button" accessibilityLabel="Already have an account? Log in" onPress={() => begin('login')} style={styles.link}>
              <AppText style={styles.small}>Already have an account? <AppText style={styles.linkText}>Log in</AppText></AppText>
            </Pressable>
            {isGuest && <Pressable accessibilityRole="button" onPress={continueGuest} style={styles.link}>
              <AppText style={styles.linkText}>Continue existing guest session</AppText>
            </Pressable>}
          </View>
        </> : <>
          <AuthBack onPress={back} disabled={busy} />
          <View style={styles.form}>
            <View style={styles.heading}>
              <AppText accessibilityRole="header" style={styles.title}>{title?.[0]}</AppText>
              <AppText style={styles.description}>{title?.[1]}</AppText>
            </View>
            <View style={styles.fields}>
              {(step === 'email' || step === 'login') && <AuthField label="Email" placeholder="you@example.com" value={email} onChangeText={editEmail}
                editable={!busy} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                autoComplete="email" textContentType={step === 'login' ? 'username' : 'emailAddress'} maxLength={254}
                returnKeyType="next" onSubmitEditing={() => step === 'login' ? passwordInput.current?.focus() : void submit()} />}
              {(step === 'password' || step === 'login') && <AuthField key={step} ref={passwordInput} label="Password" placeholder="Enter your password" password
                value={password} onChangeText={editPassword} editable={!busy} error={errors.password} autoCapitalize="none" autoCorrect={false}
                autoComplete={step === 'password' ? 'new-password' : 'current-password'} textContentType={step === 'password' ? 'newPassword' : 'password'}
                hint={step === 'password' ? 'Use 8 or more characters.' : undefined}
                returnKeyType={step === 'password' ? 'next' : 'go'} onSubmitEditing={() => void submit()} />}
              {step === 'name' && <>
                <View style={styles.nameRow}>
                  <View style={styles.nameField}><AuthField label="First name" placeholder="First name" value={firstName}
                    onChangeText={value => { setFirstName(value); setErrors({}); setError(null); }} editable={!busy}
                    autoComplete="given-name" textContentType="givenName" autoCapitalize="words" maxLength={100}
                    returnKeyType="next" onSubmitEditing={() => lastNameInput.current?.focus()} /></View>
                  <View style={styles.nameField}><AuthField ref={lastNameInput} label="Last name (optional)" placeholder="Last name" value={lastName}
                    onChangeText={value => { setLastName(value); setErrors({}); setError(null); }} editable={!busy}
                    autoComplete="family-name" textContentType="familyName" autoCapitalize="words" maxLength={100}
                    returnKeyType="go" onSubmitEditing={() => void submit()} /></View>
                </View>
                <AuthError message={errors.name ?? null} />
              </>}
              {step === 'confirmation' && <AppText style={styles.email}>{email.trim()}</AppText>}
            </View>
            <View style={styles.actions}>
              <AuthError message={error} />
              {step === 'confirmation' ? <AuthButton label="Back to log in" onPress={() => go('login')} />
                : <AuthButton label={label} onPress={() => void submit()} disabled={empty} busy={busy} />}
              {step === 'guest' && <AuthButton label="Keep using guest" onPress={continueGuest} secondary disabled={busy} />}
              {step === 'login' && <Pressable accessibilityRole="button" onPress={() => begin('email')} disabled={busy} style={styles.link}>
                <AppText style={styles.small}>New to Sprout? <AppText style={styles.linkText}>Create an account</AppText></AppText>
              </Pressable>}
              {step === 'name' && !!error && <Pressable accessibilityRole="button" onPress={() => go('login')} style={styles.link}>
                <AppText style={styles.linkText}>Already have an account? Log in</AppText>
              </Pressable>}
            </View>
          </View>
        </>}
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, minWidth: 0, backgroundColor: colors.bg.page },
  scroll: { flexGrow: 1, paddingHorizontal: space.screen, alignItems: 'center' },
  content: { flex: 1, minWidth: 0, width: '100%', maxWidth: 480 },
  welcomeHero: { alignItems: 'center', paddingTop: space.section, paddingBottom: space.xxl },
  welcomeTitle: { ...typography.display, color: colors.text.accent, textAlign: 'center', marginTop: space.section },
  welcomeDescription: { ...typography.body, color: colors.text.secondary, textAlign: 'center', marginTop: space.md, maxWidth: 300 },
  welcomeActions: { marginTop: 'auto', paddingTop: space.xxl, gap: space.sm },
  form: { paddingTop: space.xxl + space.xxl },
  heading: { gap: space.md },
  title: { ...typography.display, color: colors.text.accent },
  description: { ...typography.body, color: colors.text.secondary },
  fields: { marginTop: space.xl, gap: space.lg },
  nameRow: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  nameField: { flex: 1, minWidth: 0 },
  actions: { marginTop: space.section, gap: space.md, paddingBottom: space.xl },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm },
  small: { ...typography.small, color: colors.text.secondary, textAlign: 'center' },
  linkText: { ...typography.smallStrong, color: colors.text.accent, textAlign: 'center' },
  email: { ...typography.bodyStrong, color: colors.text.primary },
});
