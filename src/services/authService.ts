import type { Session, SupabaseClient, User } from '@supabase/supabase-js';

export type AuthSessionState =
  | { status: 'signed-out'; session: null }
  | { status: 'guest' | 'signed-in'; session: Session };

export type SignUpResult =
  | { status: 'confirmation-required'; session: null; user: User | null }
  | { status: 'signed-in'; session: Session; user: User };

export class AuthInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthInputError';
  }
}

function emailAddress(value: string): string {
  const email = value.trim();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AuthInputError('Enter a valid email address.');
  }
  return email;
}

function newPassword(value: string): string {
  // Never trim passwords: spaces may be intentional. Supabase also enforces
  // the project's password policy, which may be stricter than this minimum.
  if (value.length < 8) throw new AuthInputError('Use a password with at least 8 characters.');
  return value;
}

function verificationCode(value: string): string {
  const code = value.trim();
  // Supabase projects can configure OTP length from 6 to 10 digits.
  if (!/^\d{6,10}$/.test(code)) throw new AuthInputError('Enter the verification code from your email.');
  return code;
}

/** UI-independent auth operations. Uses the caller's SDK client/session storage.
 * Nothing here creates guests, navigates, subscribes, or stores passwords.
 * Do not call async auth operations inside onAuthStateChange callbacks.
 */
export function createAuthService(client: SupabaseClient, options: {
  emailRedirectTo?: string;
  passwordResetRedirectTo?: string;
} = {}) {
  async function restoreSession(): Promise<AuthSessionState> {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    if (!data.session) return { status: 'signed-out', session: null };
    return { status: data.session.user.is_anonymous ? 'guest' : 'signed-in', session: data.session };
  }

  async function requireNoGuest() {
    if ((await restoreSession()).status === 'guest') {
      throw new AuthInputError('Save your guest account first, or explicitly sign out of it before using another account.');
    }
  }

  async function currentUser(): Promise<User> {
    const { data, error } = await client.auth.getUser();
    if (error) throw error;
    if (!data.user) throw new AuthInputError('Sign in to continue.');
    return data.user;
  }

  return {
    restoreSession,

    async signUp(input: { email: string; password: string; name: string }): Promise<SignUpResult> {
      const email = emailAddress(input.email);
      const password = newPassword(input.password);
      const name = input.name.trim();
      if (!name || name.length > 100) throw new AuthInputError('Enter a name between 1 and 100 characters.');
      if ((await restoreSession()).status !== 'signed-out') {
        throw new AuthInputError('Sign out before creating another account. To keep guest data, link an email to your guest account.');
      }
      const { data, error } = await client.auth.signUp({
        email, password, options: { data: { name }, emailRedirectTo: options.emailRedirectTo },
      });
      if (error) throw error;
      if (data.session) return { status: 'signed-in', session: data.session, user: data.session.user };
      // Supabase can intentionally return an obfuscated user for an existing
      // address. Do not claim that a new account was definitely created.
      return { status: 'confirmation-required', session: null, user: data.user };
    },

    async signIn(input: { email: string; password: string }): Promise<Session> {
      const email = emailAddress(input.email);
      if (!input.password) throw new AuthInputError('Enter your password.');
      await requireNoGuest();
      const { data, error } = await client.auth.signInWithPassword({ email, password: input.password });
      if (error) throw error;
      return data.session;
    },

    async signOut({ discardGuest = false }: { discardGuest?: boolean } = {}): Promise<void> {
      if (!discardGuest) await requireNoGuest();
      // Sign out this device only; do not unexpectedly log out other devices.
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
    },

    async resendConfirmation(email: string): Promise<void> {
      const { error } = await client.auth.resend({
        type: 'signup', email: emailAddress(email),
        options: { emailRedirectTo: options.emailRedirectTo },
      });
      if (error) throw error;
    },

    async requestPasswordReset(email: string): Promise<void> {
      const { error } = await client.auth.resetPasswordForEmail(emailAddress(email), {
        redirectTo: options.passwordResetRedirectTo,
      });
      if (error) throw error;
    },

    /** Verify emailed codes without requiring a frontend deep-link route.
     * Email templates must include {{ .Token }}; see docs/email-password-auth.md.
     * Recovery emits PASSWORD_RECOVERY; the future UI must stay in reset mode.
     */
    async verifyEmailCode(input: { email: string; code: string; purpose: 'signup' | 'recovery' | 'guest-upgrade' }) {
      const email = emailAddress(input.email);
      const token = verificationCode(input.code);
      let guestId: string | undefined;
      if (input.purpose === 'guest-upgrade') {
        const user = await currentUser();
        if (!user.is_anonymous || user.new_email?.toLowerCase() !== email.toLowerCase()) {
          throw new AuthInputError('Request an email verification for this guest account first.');
        }
        guestId = user.id;
      } else {
        await requireNoGuest();
      }
      const type = input.purpose === 'guest-upgrade' ? 'email_change' : input.purpose === 'signup' ? 'email' : 'recovery';
      const { data, error } = await client.auth.verifyOtp({ email, token, type });
      if (error) throw error;
      if (guestId && data.user?.id !== guestId) {
        throw new AuthInputError('Unable to confirm the guest account. Please try again.');
      }
      return data;
    },

    /** First step of guest conversion. Keep the current UUID and all owned data.
     * The email must be verified before calling updatePassword.
     */
    async linkGuestEmail(email: string): Promise<User> {
      const address = emailAddress(email);
      if (!(await currentUser()).is_anonymous) throw new AuthInputError('This account is already registered.');
      const { data, error } = await client.auth.updateUser({ email: address }, {
        emailRedirectTo: options.emailRedirectTo,
      });
      if (error) throw error;
      return data.user;
    },

    /** Used after recovery verification or after verifying a guest's email.
     * The caller must retain the update-password step until this succeeds.
     */
    async updatePassword(password: string): Promise<User> {
      const value = newPassword(password);
      const user = await currentUser();
      if (user.is_anonymous || !user.email || !user.email_confirmed_at) {
        throw new AuthInputError('Verify your email before setting a password.');
      }
      const { data, error } = await client.auth.updateUser({ password: value });
      if (error) throw error;
      return data.user;
    },
  };
}
