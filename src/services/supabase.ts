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

// Importing this has no auth side effects. AuthProvider restores saved sessions.
export const authService = createAuthService(supabase);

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
