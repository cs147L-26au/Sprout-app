import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { authService, supabase } from '../services/supabase';

type AuthState = {
  session: Session | null;
  loading: boolean;
  error: string | null;
  canEnterApp: boolean;
  retry: () => void;
  continueGuest: () => void;
  openAuth: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth requires AuthProvider');
  return value;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [acceptedGuestId, setAcceptedGuestId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let authEventReceived = false;
    setLoading(true);
    setError(null);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!active) return;
      authEventReceived = true;
      // Keep SDK callbacks synchronous. Account data loads in the root gate.
      setSession(next);
      setLoading(false);
      setError(null);
      if (!next) setAcceptedGuestId(null);
    });
    void authService.restoreSession().then(result => {
      if (!active || authEventReceived) return;
      setSession(result.session);
      setLoading(false);
    }).catch(cause => {
      if (!active || authEventReceived) return;
      setError(cause instanceof Error ? cause.message : 'Unable to restore your session.');
      setLoading(false);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [attempt]);

  const canEnterApp = !!session && (!session.user.is_anonymous || acceptedGuestId === session.user.id);
  return <AuthContext.Provider value={{
    session, loading, error, canEnterApp,
    retry: () => setAttempt(value => value + 1),
    continueGuest: () => {
      if (session?.user.is_anonymous) setAcceptedGuestId(session.user.id);
    },
    openAuth: () => setAcceptedGuestId(null),
  }}>{children}</AuthContext.Provider>;
}
