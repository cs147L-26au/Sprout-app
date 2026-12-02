import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import { createAuthService } from './authService';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

if (!url || !key) {
  throw new Error('Add the Supabase URL and publishable key to .env.local, then restart Expo.');
}

export const supabase = createClient(url, key, {
  auth: {
    ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

// Ready for future login/signup screens; importing this has no auth side effects.
export const authService = createAuthService(supabase);

let guestSessionRequest: Promise<void> | null = null;

// Reuse the saved identity and share startup work across React remounts.
// Legacy startup only. Replace this call with authService.restoreSession when
// login navigation is implemented; do not disable hosted guest sign-ins yet.
export function ensureGuestSession(): Promise<void> {
  return guestSessionRequest ??= (async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!data.session) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
    }
  })().finally(() => { guestSessionRequest = null; });
}

// Register from the root layout so remounts/Fast Refresh clean up the listener.
export function startSupabaseSessionRefresh() {
  if (Platform.OS === 'web') return;

  const syncRefresh = (state: string | null | undefined) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  };
  syncRefresh(AppState.currentState);
  const subscription = AppState.addEventListener('change', syncRefresh);

  return () => {
    subscription.remove();
    void supabase.auth.stopAutoRefresh();
  };
}
