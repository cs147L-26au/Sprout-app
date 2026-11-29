# Supabase database setup

The migration creates eight tables and their permissions. It does not connect the
app, import mock content, or change your hosted project until you run it.

## Apply once

1. Open your Supabase project → SQL Editor → New query.
2. Paste the entire contents of `migrations/20261124000000_create_sprout.sql`.
3. Run it as the default `postgres` role. Check Table Editor for the eight tables.

The migration runs in a transaction: a failure rolls back its changes. It is meant
for a new project without these tables; don't rerun it after a successful apply.
No URL, key, or password needs to be inserted into the SQL.

## Permissions

| Data | Signed-in users can… |
| --- | --- |
| Profiles | Read display profiles; create and edit only their own |
| Gardens | Read |
| Memberships | Read their own; join, leave, and update their own last visit |
| Ideas | Read; submit a new seed as themselves |
| Polls | Read |
| Poll votes | Read their own; cast or change one vote per open poll |
| Replies | Read; post as themselves to a selected/implemented idea or poll |
| Reactions | Read their own; add/remove their own waters or upvotes |

Anonymous Auth users have the same permissions above; signed-out requests have
no access. Garden membership is not required to submit or
interact, matching the mock service. Ideas and replies are append-only for app
users for now, since editing/deleting them isn't in the UI.

Only SQL Editor/trusted administration can create gardens/polls or select/implement
ideas. Selection requires `selected_at`; implementation also requires
`implemented_at`. Waters never change status. New waters require a selected idea;
new seed upvotes require a seed. Historical reactions can be removed by their user
without changing lifecycle status. Poll options cannot change once votes exist.

## App connection

- Enable anonymous sign-ins in Authentication settings. The app restores its saved
  session or creates a guest automatically; no email/password or sign-out UI is used.
  Clearing the session loses access to that identity. Another device gets a new guest.
- The app creates a profile on first authenticated load using the Auth UUID; there
  is no database signup trigger. Never use mock user IDs such as `dom` in the database.
- Content IDs are text, preserving restaurant slugs. New ideas/replies receive
  generated IDs unless the app supplies one for safe retry. Dates use server defaults.
- Read personal votes/reactions directly. For shared counts, call
  `supabase.rpc('garden_engagement', { p_garden_id: gardenId })`. It returns totals
  by target/kind/option, without user IDs. A missing count means zero.
- Insert a poll vote initially; update only `option_id` to change it. Generic
  full-row upserts include protected columns and are intentionally not allowed.
- Adding a reaction twice is blocked by uniqueness. The service should treat a
  duplicate of the desired reaction as already present. Remove using a filtered
  delete. Submitting an idea does not automatically upvote it in this migration.
- Deleting an Auth account through trusted administration cascades its profile,
  memberships, submissions and interactions. App users cannot delete profiles.

## Verification

`tests/permissions.sql` checks schema constraints and permissions with two users,
an anonymous role, and an administrative role. Run only on a disposable/local
Supabase database after the migration; test data is rolled back. The migration
and 60 assertions passed in isolated PostgreSQL (PGlite) with Supabase Auth/role
stubs. Hosted Auth and the mobile integration still need end-to-end testing.

## Starter content and testing in the app

`seed.sql` currently adds 11 gardens and two owner polls. Finalize demo content
before running it in SQL Editor after the schema migration. It is safe to rerun
and never overwrites existing rows. New guests start with no memberships or votes.
Join a garden, post an idea, upvote it, restart, and check
that the selection/count remain. In Table Editor, upvoting inserts a `reactions`
row; removing the upvote deletes that row. Shared totals are calculated by the RPC.

No mock ideas, fake supporters, or historical interactions are imported. Owner
selection/implementation stays administrative. Notifications remain empty until
a live activity system is added. Two-account tests against hosted Supabase are
still needed; the adapter tests use the real SDK with a simulated HTTP backend.
