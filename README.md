# CS 147L final project starter

A minimal Expo SDK 58 + TypeScript app with Expo Router.

## Start with Expo Go

Use **Node.js 22.23.3** and npm. In this directory, run:

```sh
npm install
npm start
```

Make sure you have an **SDK 58-compatible Expo Go** app installed on your phone.
Scan the QR code with your phone and edit `src/app/index.tsx`. Keep the computer
and phone on the same network. If the network blocks local connections, try
`npm start -- --tunnel` and follow any CLI setup prompts.

## App structure and navigation

Routes live in `src/app/`. Shared components and data stay outside that directory.

```text
src/app/
  _layout.tsx                 Root stack and shared detail screens
  (tabs)/
    _layout.tsx              Home, Discover, and Profile tabs
    index.tsx                Home
    discover.tsx             Discover
    profile.tsx              Profile
  garden/[gardenId].tsx      Garden details
  poll/[pollId].tsx          Poll and replies
  discussion/[discussionId].tsx  Idea discussion and watering
src/components/              Shared screen and navigation card components
src/data/                    Mock community data, shared store, and artwork
src/types/                   Shared TypeScript types
src/theme/                   Visual tokens
src/services/                Async data service and Supabase client
assets/                      Icons, plants, images, and fonts
```

The detail screens open above the tabs. Back returns to the previous screen,
including the Home or Discover tab where the journey began.

## Move to your group's development build

**Before shared or EAS builds, the teaching team must configure your group.**
The `com.example.cs147lfinalstarter` identifiers in `app.json` are placeholders
for local native builds. The teaching team will push a commit that replaces both `ios.bundleIdentifier` and
`android.package` with your group's unique identifiers and sets the Expo owner,
EAS project ID (`extra.eas.projectId`), slug, and URL scheme. Do not register the
placeholder identifiers for your group's app.

After that configuration, one build leader installs the development client:

```sh
npx expo install expo-dev-client
```

Commit both `package.json` and `package-lock.json`. Teammates pull those changes
and run `npm ci`. Build and install the matching development app as described
below, then start its server:

```sh
npm run start:dev
```

Scan the QR code to open your installed development app. 

## For build leaders: generate builds

After the teaching team configures your EAS project and you have installed
`expo-dev-client`, sign in with **your own invited Expo account**:

```sh
npx eas-cli@latest login
npx eas-cli@latest whoami
npx eas-cli@latest project:info
```

Confirm that the owner and project are your assigned group. Run only the command
for the platform and kind of build you need:

```sh
# Development app for a physical device; loads code from a development server.
npx eas-cli@latest build --profile development --platform ios
npx eas-cli@latest build --profile development --platform android

# Standalone preview; bundles the current code for independent testing.
npx eas-cli@latest build --profile preview --platform ios
npx eas-cli@latest build --profile preview --platform android
```

Share the resulting installation link. Physical iOS devices must be registered
in the class Apple Developer account's provisioning profile, which the teaching team will contact you about.

**One app identity:** The profiles use the same app identifiers. Installing a
preview replaces the development app on that device. Reinstall the development
app before returning to `npm run start:dev`.

### Development builds for simulators

An iPhone build cannot run in an iOS Simulator. For a simulator development app,
use the separate profile, then install the completed simulator build:

```sh
npx eas-cli@latest build --profile development-simulator --platform ios
npx eas-cli@latest build:run --platform ios
```

Select the simulator build when prompted, then use `npm run start:dev` and press
`i`. For Android, install the development APK on your emulator and press `a`.

Alternatively, with the native development tools installed and your group's
configuration ready, build and install locally:

```sh
npx expo run:ios
npx expo run:android
```

These commands compile native apps. They differ from `npm run ios` and
`npm run android`, which open Expo Go. Rebuild your development app after adding
native libraries or changing native configuration.

## Replace the placeholder branding

Change `expo.name` in `app.json`. Replace `assets/icon.png`,
`assets/adaptive-icon.png`, and `assets/splash-icon.png` with your own PNGs. The
included images are all 1024 x 1024; the app icon is opaque and the adaptive/splash
images have transparent backgrounds. Adjust the splash plugin's background color
and image width in `app.json` as needed.

Verify the installed icon and splash screen in a **preview build**. Rebuild after
changing these native assets.

## Checks and credentials

```sh
npm run typecheck
npx expo install --check
npx expo-doctor@latest
```

Keep passwords, signing files, and server-side keys out of the repository.

## Reference

- [Expo CLI launch targets](https://docs.expo.dev/more/expo-cli/)
- [Start developing and Expo Go sign-in](https://docs.expo.dev/get-started/start-developing/)
- [SDK 58 release notes and tunnels](https://expo.dev/changelog/sdk-58)
- [Expo Router setup](https://docs.expo.dev/router/installation/)
- [Development builds](https://docs.expo.dev/develop/development-builds/introduction/)
- [Build profiles](https://docs.expo.dev/build/eas-json/)
- [iOS Simulator builds](https://docs.expo.dev/build-reference/simulators/)
- [Internal distribution](https://docs.expo.dev/build/internal-distribution/)
- [Splash screen and app icon](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/)
- [Environment variables](https://docs.expo.dev/guides/environment-variables/)

## Local restaurant API backend

See [server setup](server/README.md) for the server-only Geoapify environment
variable and `npm run server`. Discover fetches Geoapify business details through the restaurant backend.

## Supabase backend

Welcome, email/password login, and a three-step signup are connected to the
reusable auth service. See [auth service and setup](docs/email-password-auth.md) for
signup/login, email verification, password recovery, and guest conversion.
Email confirmation is disabled in the hosted project for development.

The app restores saved sessions and shows Welcome when signed out. It no longer
creates guest accounts. Existing guests can keep using their saved session or
explicitly leave it before signup/login. Profile provides sign-out for registered
accounts. The first-run tour starts after account data loads and is saved per user.
Memberships, submissions, replies, votes and reactions are saved in the database.
Mock fixtures remain for tests; the live app reads content and interactions from
Supabase, including any demo content imported through the seed file.
See [database setup](supabase/README.md) and the [data model](docs/data-model.md).
Run `npm run test:home` for mock and Supabase-adapter regression tests.

Copy `.env.example` to `.env.local` and fill in your project's URL and publishable
key. Restart Expo after changes. The client is in `src/services/supabase.ts`;
native sign-in sessions use AsyncStorage, while interaction data lives in Supabase.
Never put a secret or service-role key in Expo public environment variables.

Enable the Email provider and email signups in Supabase Authentication settings.
A profile is created on first load using the signup name, with Dominic Cheng as
the legacy guest fallback. New accounts start with no joined gardens. Users choose gardens in Discover. Existing profiles, memberships, votes, and waters are preserved. Registered users can log in on another device
with the same credentials. Clearing a guest session loses access to that identity.

`supabase/seed.sql` imports the existing demo content and counts: 11 gardens,
13 ideas across all growth stages, two polls, four replies, and fictional supporters.
See [seed contents and instructions](supabase/README.md#starter-content-and-testing-in-the-app).
For a new project, run the whole file in SQL Editor after the schema migration.
The seed has been applied to the shared Sprout Supabase project. Reruns preserve
existing content and real guest interactions.
Once seeded, open the app, join a garden in Discover, submit an idea or
vote, then restart to verify persistence. Leaving a starter garden stays saved.

Live persistence was verified in the iOS simulator on 2026-11-30: joining a garden,
adding/removing a water, and casting/changing a poll vote survived two full Expo Go
close-and-reopen cycles. The corresponding Supabase records were checked directly.
See [verification details](supabase/README.md#verification) for the tested scope.

The Profile tab provides counts and refresh. Data refreshes on load and after
writes; realtime subscriptions and live notifications are not implemented yet.

## Discover business details

The restaurant API is hosted at `https://sprout-restaurant-api.onrender.com`.
Set `EXPO_PUBLIC_RESTAURANT_API_URL` in `.env.local` to that origin, then restart
Expo. The EAS `preview` environment uses the same URL. Existing standalone builds
must be rebuilt to pick up the change; `.env.local` is ignored by Git and is not
uploaded to EAS. See [backend deployment details](server/README.md#deployment-render).

For local backend development, set `GEOAPIFY_API_KEY` in `server/.env` and run
`npm run server`. Use `http://localhost:3001` for an iOS simulator or
`http://10.0.2.2:3001` for an Android emulator. For a physical device, run the server
with `HOST=0.0.0.0` and use your computer's LAN IP. The Expo tunnel does not expose
this separate server.

Discover displays provider names and straight-line distances in miles from a fixed
Stanford Main Quad pin (37.4275, -122.1697), matched to gardens by stable ID.
The backend computes distances from Geoapify coordinates and sorts nearest first. Categories/photos/prices remain curated.
It supports retry and pull-to-refresh, retaining previous results on refresh failure.
The pin is a fixed demo origin, not device GPS. Addresses, hours, and phone numbers
are not displayed in Discover. The Geoapify key stays exclusively on the backend.
