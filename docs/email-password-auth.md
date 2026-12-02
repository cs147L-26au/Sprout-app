# Email and password authentication

The auth service is ready for UI integration. This branch adds no screens or
navigation changes. Email confirmation was disabled in the hosted project for
development on 2026-12-02. The existing app still starts
with `ensureGuestSession()`; removing that call before adding a signed-out screen
would leave new users at the loading screen.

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
`code` and `status` so the eventual UI can handle expired codes, unconfirmed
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
4. Keep anonymous sign-ins enabled while the current app still calls
   `ensureGuestSession()`. Disable new anonymous sign-ins only when the UI has
   switched to registered accounts. Disabling guest creation does not convert
   existing guests or revoke their existing database permissions.

Code verification avoids needing a deep-link route for testing. If the future UI
uses email links instead, construct the service with `emailRedirectTo` and
`passwordResetRedirectTo` set to real, allow-listed callback URLs. Implement the
callback/session handling before relying on those links. The current SDK client
has `detectSessionInUrl: false`; this branch does not install a link listener.

References: [password authentication](https://supabase.com/docs/guides/auth/passwords),
[guest conversion](https://supabase.com/docs/guides/auth/auth-anonymous/convert),
[email templates](https://supabase.com/docs/guides/auth/auth-email-templates), and
[OTP configuration](https://supabase.com/docs/guides/local-development/cli/config#auth.email.otp_length).

## Flows for the eventual UI

### New account

Call `signUp` with the user's name, email, and password. For
`confirmation-required`, show a check-email state without claiming that a new
account was definitely created: Supabase can obscure duplicate-email signups.
Verify the code with purpose `signup`, or let a properly implemented email-link
flow confirm the account before password login. Once authenticated, the existing
garden service creates the profile using the supplied name and initializes the
starter memberships.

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

### App integration still to do

Replace the root layout's `ensureGuestSession()` call with `restoreSession()` and
handle the signed-out and guest states explicitly. Connect login, signup,
verification, password update, and logout actions. Retain the existing account
change cleanup in the garden store and keep auth event callbacks synchronous.
The root currently shows a session error on logout and a loading screen when
signed out; these navigation behaviors are intentionally deferred with the UI.

## Verification

On 2026-12-02, eight live checks passed against the configured Supabase project:
provider settings, immediate registered-user signup, server session validation,
signup logout, incorrect-password rejection, fresh-client login with the same
user ID, SDK session restoration, and final logout. No frontend screens or app
data were changed. The temporary auth test scripts were removed after validation.

Actual email delivery, password recovery, guest conversion, native AsyncStorage
restoration, and data isolation between two registered users still need live
verification before rollout. Run `npm run typecheck` to check the service types.
