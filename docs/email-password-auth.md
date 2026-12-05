# Email and password authentication

The app restores the saved Supabase session on startup. Signed-out users see
Welcome, with email/password login and a three-step signup (email → password →
name). Email confirmation was disabled in the hosted project for development on
2026-12-02, so new accounts enter the app immediately. Startup no longer creates
anonymous accounts.

`src/auth/AuthFlow.tsx` retains the earlier Figma onboarding layout and uses the
Final Design System's original pixel sprout, back icon, Host Grotesk type,
semantic colors, 20-point side padding, and 52-point buttons with 12-point corners.
Passwords stay in component memory and are cleared on successful submission or
when switching between signup and login. The signup request runs only after the
name step, so abandoning an earlier step does not create an account.

`src/services/authService.ts` contains the UI-independent implementation.
`src/services/supabase.ts` exports `authService`, bound to the existing Supabase
client and its session storage. No new dependencies, backend password database,
service-role key, or database migration are required. Supabase handles password
hashing, verification, and session tokens. The existing `auth.uid()` policies
work with both anonymous and registered Auth users.

## Service contract

| Method | Behavior |
| --- | --- |
| `restoreSession()` | Returns `signed-out`, `guest`, or `signed-in`. Restores/refreshes the SDK session without creating an account. |
| `signUp({ email, password, name })` | Requires a signed-out client; returns `confirmation-required` or `signed-in`. Stores the display name in Auth metadata for existing profile initialization. |
| `signIn({ email, password })` | Returns the session and lets the SDK persist it. Rejects while a guest session is active. |
| `signOut()` | Signs out this device only. Refuses to discard a guest by default. |
| `resendConfirmation(email)` | Requests another signup confirmation email. |
| `requestPasswordReset(email)` | Requests a recovery email; does not itself sign anyone in. |
| `verifyEmailCode({ email, code, purpose })` | Verifies `signup`, `recovery`, or `guest-upgrade` codes, returning Supabase's user/session result. |
| `linkGuestEmail(email)` | Begins verification of an email on the current guest UUID. Does not set a password yet. |
| `updatePassword(password)` | Sets a password for the current verified email account, including after recovery or guest conversion. |

New passwords must have at least eight characters; Supabase may enforce a stricter
project policy. Existing passwords are accepted at login without applying the new
password minimum. Passwords are never trimmed, logged, or persisted by this
service. Input mistakes throw `AuthInputError`; Supabase errors retain their
`code` and `status` so the UI can handle expired codes, unconfirmed
emails, invalid credentials, and rate limits.

`restoreSession()` is client session state, not a replacement for server-side
authorization. Database access continues to be enforced by Supabase RLS.

## Supabase configuration

The hosted project currently has the Email provider enabled and **Confirm email
disabled** for development, verified on 2026-12-02. New email/password signups
receive a session immediately and do not need an email sender. Password recovery
and the guest email-verification flow still require email delivery. The remaining
setup below is for enabling those flows and preparing for rollout.

1. Enable the Email provider and email signups. Re-enable **Confirm email** when
   email delivery and the verification UI are ready for rollout.
   Match the project's password minimum to eight or more characters.
2. To preserve existing guest accounts, enable **Manual linking**. Conversion
   links an email to the existing Auth user; it does not create another UUID.
3. For code verification, include `{{ .Token }}` in the **Confirm signup**,
   **Reset password**, and **Change email address** email templates. The service
   accepts the configured 6–10 digit code. A confirmation-link-only template
   cannot be used with the code entry method. Use an appropriate configured
   mail sender for the intended test recipients; hosted mail limits still apply.
4. The app no longer calls `signInAnonymously()`. New anonymous sign-ins can be
   disabled after older app versions have switched to registered accounts.
   Disabling guest creation does not convert existing guests or revoke their
   existing database permissions. No hosted setting is changed by this UI update.

Code verification avoids needing a deep-link route for testing. If the future UI
uses email links instead, construct the service with `emailRedirectTo` and
`passwordResetRedirectTo` set to real, allow-listed callback URLs. Implement the
callback/session handling before relying on those links. The current SDK client
has `detectSessionInUrl: false`; this branch does not install a link listener.

References: [password authentication](https://supabase.com/docs/guides/auth/passwords),
[guest conversion](https://supabase.com/docs/guides/auth/auth-anonymous/convert),
[email templates](https://supabase.com/docs/guides/auth/auth-email-templates), and
[OTP configuration](https://supabase.com/docs/guides/local-development/cli/config#auth.email.otp_length).

## UI integration

`AuthProvider` subscribes to auth events and restores existing sessions without
creating users. The root gate shows the auth screens before loading account data.
After authentication, the garden service initializes the profile without joining any gardens;
only then does the app and tour mount. Account changes clear the previous garden
store and remount the tour. Tour completion is saved per user ID on this device.
Profile has a sign-out action for registered users.

Existing guests see a choice: continue their saved session, or explicitly leave
it before signup/login. The latter warns that guest data will not transfer and
access cannot be recovered. Profile lets guests return to that choice without
signing them out. There is no new guest creation or automatic guest conversion.

The UI includes loading, disabled, validation, and server-error states, password
visibility controls, native autofill, keyboard avoidance, and back navigation.
If signup returns no session, it shows a check-email message and a return-to-login
action. Email verification, guest conversion, and password recovery remain
service-only flows until mail delivery and callback/code screens are configured.

### New account

Call `signUp` with the user's name, email, and password. For
`confirmation-required`, show a check-email state without claiming that a new
account was definitely created: Supabase can obscure duplicate-email signups.
Verify the code with purpose `signup`, or let a properly implemented email-link
flow confirm the account before password login. Once authenticated, the existing
garden service creates the profile using the supplied name and leaves memberships empty until the user joins a garden.

### Existing guest keeps their data

1. Restore the current guest session. Do not sign it out or call `signUp`.
2. Call `linkGuestEmail(email)` to send verification.
3. Verify the code with purpose `guest-upgrade`. This must use the email pending
   on the current guest account. An expired/invalid code keeps the guest session.
   Calling `linkGuestEmail` again requests another email, subject to rate limits.
4. Call `updatePassword(newPassword)` after verification succeeds. Keep the UI in
   this step until it succeeds, even if Supabase has already emitted `SIGNED_IN`.

The UUID stays the same, so profiles, memberships, posts, and votes keep their
owner. Existing profile names are preserved. If the app closes after email
verification but before setting the password, the verified account can still use
the recovery flow to finish setting one. The eventual UI should persist enough
non-secret flow state to resume the password step; `signed-in` alone does not
prove that a password has been set.

An email already belonging to another account must use a separate sign-in flow;
this service does not merge accounts. Only after the user explicitly chooses to
give up access to the current guest should the UI call
`signOut({ discardGuest: true })`, followed by `signIn`. This does not move the
guest's data into the other account.

### Forgotten password

Call `requestPasswordReset`, show a generic check-email message, then verify with
purpose `recovery`. Supabase emits `PASSWORD_RECOVERY`; remain in the password
reset flow and call `updatePassword`. Do not route straight to Home merely
because the verification returned a session. SDK session persistence and token
refresh use the existing client configuration.

## Verification

On 2026-12-02, eight live checks passed against the configured Supabase project:
provider settings, immediate registered-user signup, server session validation,
signup logout, incorrect-password rejection, fresh-client login with the same
user ID, SDK session restoration, and final logout. No frontend screens or app
data were changed. The temporary auth test scripts were removed after validation.

After connecting the screens on 2026-12-02, the native iOS flow was checked in an
isolated simulator: first-launch Welcome, invalid-email feedback, password minimum,
signup, the supplied profile name and starter gardens, first-run tour, sign-out,
incorrect-password feedback, login, and AsyncStorage restoration after reload.
The completed tour did not repeat on login/reload. The preview account was signed
out, and the original simulator's guest session was preserved. No test scripts or
test credentials are included in the codebase.

Actual email delivery, password recovery, guest conversion, Android device
behavior, and data isolation between two registered users still need live
verification before rollout. Run `npm run typecheck` to check the app and service types.
