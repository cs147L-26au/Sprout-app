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

The email/password service is connected to Welcome, login, and signup screens. See
[the auth setup guide](../docs/email-password-auth.md) for provider settings,
confirmation codes, recovery, and preserving existing guest identities. No schema
change is required.

- Enable the Email provider and email signups in Authentication settings. The app
  restores saved sessions or shows Welcome; it no longer creates anonymous users.
  Existing guests can continue their session or explicitly leave it before login
  or signup. Clearing a guest session loses access to that identity. Registered
  users can sign out from Profile and log back into the same account on any device.
- The app creates a profile on first authenticated load using the Auth UUID; there
  is no database signup trigger. Never use mock user IDs such as `dom` in the database.
- Starter defaults live in `src/data/mockData.ts`: new profiles use Dominic Cheng
  unless Auth supplies a name. Each account joins Blue Bottle, Boba Guys, Joe & The
  Juice, and Ramen Nagi once. Existing profiles and votes/waters are preserved.
  After all memberships save, Auth user metadata gets `sprout_starter_initialized`.
  This is a setup marker, not a permission flag. A failed setup retries without
  duplicates; later loads never rejoin gardens the user left. Existing guests
  without the marker receive the same setup on their next load.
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
stubs.

On 2026-11-30, the seeded hosted project was tested through Expo Go in the iOS
simulator. Anonymous sign-ins were enabled. Expo Go was fully closed from the app
switcher and reopened twice; the saved guest session restored the interactions.
Read-only SQL queries independently verified the corresponding database records.

| Live test | Verified result |
| --- | --- |
| Join Boba Guys | Membership row saved and garden remained joined after restart |
| Water Cold brew oolong | Own reaction row saved; total increased from 2 to 3 and remained watered after restart |
| Remove that water | Own row removed; total returned to 2 and stayed removed after the second restart |
| Vote for Taro balls | Vote row saved and selection restored after the first restart |
| Change vote to Lychee jelly | Existing vote changed; total stayed at 28 and the new selection survived the second restart |

The persistence test left Boba Guys joined, Lychee jelly selected, and the test water removed.
After adding starter setup, the simulator showed all four starting gardens and
the intended Home feed order. A read-only database check confirmed four guest
memberships, the saved initialization marker, and the unchanged Lychee jelly vote.
Local tests cover fresh profiles, interrupted setup retries, and leaving all
starter gardens without being automatically rejoined on a later load.
Live persistence of new ideas, replies, seed/reply upvotes, and two-device account
isolation were not exercised in this session. These remain separate follow-up
checks; local tests do not substitute for those hosted app tests.

## Starter content and testing in the app

`seed.sql` preserves the content and counts from `src/data/mockData.ts`:

| Records | Count |
| --- | --- |
| Gardens | 11 |
| Demo profiles | 89: 5 named authors + 84 generated supporters |
| Demo memberships | 4, belonging to fictional Dominic |
| Ideas | 13: 2 seeds, 7 selected plants, 4 implemented blooms |
| Owner-created polls | 2 |
| Poll votes | 111: Halloween 29/21/34; toppings 12/9/6 |
| Replies | 4 |
| Reactions | 101: 40 waters, 51 seed upvotes, 10 reply upvotes |

The content is concentrated in Blue Bottle and Boba Guys. Some seed upvotes are
historical support for ideas that were later selected or implemented, so only
16 of the 51 seed upvotes appear on the two remaining seeds.

Run the entire `seed.sql` in SQL Editor as `postgres` after the schema migration.
It runs in one transaction. Temporary import tables disappear at commit; no new
permanent tables or policies are needed. The project owner has applied this seed
to the shared hosted project, and its content was used in the live tests above.

Demo profiles need matching `auth.users` placeholder rows because of the existing
foreign key. The script creates these with stable UUIDs and `sprout_demo: true`
metadata, without emails, passwords, identities, or sessions. They are fictional
data owners, separate from testers' guest accounts; the app never signs in as them.
This follows Supabase's [placeholder seed user example](https://supabase.com/docs/guides/local-development/cli-workflows#step-4-add-seed-data).

Rerunning skips existing content and does not reset owner decisions, timestamps,
or real guests' interactions. Historical seed upvotes are inserted before newly
created ideas are promoted, so validation stays enabled throughout the import.
The script fills missing demo rows; it is not an update or reset script.

After the seed is applied, guests get four starter memberships on first load,
with no preselected votes or waters. Home starts with the Halloween poll, Oat milk
for every tea, then the topping poll, following the Figma Home's content order
while retaining the real restaurant catalog. Shared ideas keep their original
authors; initialization does not clone submissions or fabricate personal counts.
Figma's full Profile layout, notification fixtures, and exact bloom totals are
not implemented by this starter setup.

Try watering Cold brew oolong: its two waters
become three and it grows; removing your water returns it to two. Post an idea or
vote, restart, and check that your activity remains. In Table Editor, upvoting
inserts a `reactions` row; removing it deletes only your row. Shared totals come
from the RPC.

Owner selection/implementation stays administrative. The two fixture activity
messages are not imported because notifications have no database table yet.
Local seed checks verified all eight collections against the mock fixtures,
repeat runs, guest watering permissions, and preservation of owner edits, blooms,
and closed polls.
