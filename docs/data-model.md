# Data model and async service

The app uses an asynchronous, session-only mock backend. It does not connect to
Supabase or persist across app restarts. Owner selections, implementations and polls
are predefined. No user command can promote an idea or mark it implemented.

## Eight record collections

See `src/types/model.ts` for the exact TypeScript contracts.

| Collection | Identity / uniqueness | Relationships |
| --- | --- | --- |
| profiles | id | Eventually the Supabase Auth user ID |
| gardens | id | Restaurant community |
| memberships | userId + gardenId | Profile and garden; joinedAt and lastVisitedAt |
| ideas | id | Garden and author; seed/selected/implemented lifecycle |
| polls | id | Garden; options embedded with stable option IDs |
| pollVotes | userId + pollId | Profile, poll and one valid embedded option |
| replies | id | Author and exactly one idea or poll |
| reactions | userId + kind + target | Water/seed_upvote targets an idea; reply_upvote targets a reply |

Idea selection and implementation dates belong to the same record as the original
submission. Plant size is derived from current water records. The provisional
thresholds in `GROWTH_THRESHOLDS` are 0–2 sprout, 3–5 growing, 6+ budding. These retain
the existing demo thresholds and are configurable, not thresholds specified by Figma.
Only implemented status produces a flower, independent of water count.

A user can add/remove only their own water, with at most one per selected idea.
Removing it can shrink the plant. Seeds and implemented ideas cannot receive new
waters in this prototype. Seed upvotes remain attached when an idea is selected;
they do not become waters. Poll votes are independent and do not drive growth.
Poll visuals are fixed sprouts. Completed ideas appear in the garden and collection.

Personal views are queries, not extra storage: memberships give joined gardens;
authorId gives all submitted ideas, including selected/implemented ones; reactions
and pollVotes give interactions. `submittedIdeas` and `wateredIdeas` expose common
personal selectors. Collection entries and engagement counts are derived as well.

## Four implementation files

- `src/data/mockData.ts`: the central file for mock community content and fixture
  construction. It imports the existing restaurant catalog rather than copying it.
  It merges repeated seed/plant/flower demo copy into one lifecycle record and
  creates individual mock supporters for every count.
- `src/types/model.ts`: the eight record types, derived screen-data types, and
  configurable growth rules. The derived types are not extra database tables.
- `src/services/gardenService.ts`: the async service contract, mock implementation,
  validation, and conversion of records into screen data. It simulates latency and
  returns detached snapshots. Tests can inject failures with beforeRequest and
  choose a userId to exercise account isolation.
- `src/data/homeGardens.ts`: the existing screen-facing entry point, now containing
  the shared store, React hooks, actions and selectors. It serializes requests,
  exposes loading/pending/error states, and keeps successful data after failures.

Artwork selection lives alongside the existing SVGs in `src/data/plantSvg.ts`.
Screens clear drafts and show success only after a successful service response.
Commands never accept a user/author ID; the service resolves the session user.
Memberships and reactions specify desired state so repeating a write does not
accidentally toggle twice. New idea/reply requests must not be automatically retried
after an ambiguous network failure without an idempotency key in a future backend.

Activity remains a demo fixture with session-only read flags; a real notification
table and delivery are deferred. Flowers currently use the existing daisy SVG,
with flowerStyle reserved for more variants.

## Supabase migration

Implement GardenService with authenticated queries and mutations, and replace the
adapter at the composition point. Supply gardens through load(), not static screen
imports. The initial SQL migration is in `supabase/migrations`; see `supabase/README.md`
for setup. Generate database types after applying it; these domain types are not
a generated Supabase schema. A full screen snapshot is convenient for
the prototype; pagination and targeted refreshes can be introduced as data grows.

The migration enforces relationships, uniqueness, valid reaction/reply targets,
and poll choices. RLS restricts individual interactions to their owner, and column
grants prevent clients from setting lifecycle state or rewriting authorship.
Garden content is readable by signed-in users. Owner operations require trusted
administrative access until an owner interface and its authorization are added.
Shared counts come from `garden_engagement(garden_id)`, not other users’ private
interaction rows. Test the integration with two real accounts before shipping.

Run `npm run typecheck` and `npm run test:home` for the data/service regression suite.
