# Sprout App — Claude Memory

## Project
- Expo / React Native 0.88.1 / React 19.3.0 / expo-router v3
- TypeScript strict mode; run `npx tsc --noEmit` to check
- Entry: `src/app/_layout.tsx` → TourProvider wraps everything

## Design system
- Colors: `src/theme/colors.ts` — forest green `#1F3A24`, beige `#F2F0EB`, white card
- Typography: `src/theme/typography.ts` — Host Grotesk 400/500/600
- Structural motif: dark-green header band + beige rounded card area (24px top radius), used in Home, Discover, Garden, SeedTray
- Glass: `BlurView` + `rgba(255,255,255,0.42)` on tab bar, back buttons, garden header buttons
- Plant SVGs: 5 pixel-art stages in `src/data/plantSvg.ts`: seed → planted → sprout → growing → budding; rendered via `SvgXml` from react-native-svg

## Key screens
- `src/app/(tabs)/index.tsx` — Home: green header band + "Your gardens" card + feed of PlantCards
- `src/app/(tabs)/discover.tsx` — Discover: green header with search/chips + beige card list
- `src/app/garden/[gardenId].tsx` — Garden detail: hero image + info band + tile grid + seed tray
- `src/app/seedtray/[gardenId].tsx` — SeedTray: composer + sorted seed list
- `src/app/discussion/[discussionId].tsx` — Discussion: plant hero + replies + composer
- `src/app/(tabs)/profile.tsx` — Placeholder with "Restart tour" button

## Tour system (implemented)
Files: `src/tour/`
- `tourStorage.ts` — AsyncStorage persistence (`sprout:tour:v1:complete`)
- `tourSteps.ts` — `buildTourSteps(gardenId)` returns 6 steps; each step has `navigateTo?` / `navigateFrom?` for screen routing
- `TourContext.tsx` — `TourProvider` + `useTourContext()`; uses stateRef pattern for sync reads in callbacks; navigation called BEFORE setState
- `useTourTarget.ts` — hook screens use to register elements; accepts optional `scrollViewRef` for auto-scroll; uses `React.ElementRef<typeof View>` for RN 0.88 compat
- `TourOverlay.tsx` — SVG evenodd spotlight, animated card, plant growth, progress dots

Tour steps:
1. Home → `home-gardens-card` (seed)
2. Home → `home-first-plant` (planted)
3. Discover → `discover-header` (sprout) — navigates via `router.navigate('/(tabs)/discover')`
4. Garden → `garden-tile-grid` (growing) — navigates via `router.push('/garden/[gardenId]')`
5. Garden → `garden-seed-tray` (budding) — auto-scrolls
6. Garden → `garden-suggest-btn` (budding) — auto-scrolls

Overlay architecture:
- Renders as sibling of `<Stack>` in `_layout.tsx`, so it sits above all navigation
- Base dim + spotlight evenodd SVG layer (react-native-svg) using `fillRule="evenodd"`
- Full-screen Pressable absorber blocks all touches; only the card is interactive
- Swipe-back disabled on `garden/[gardenId]` via `gestureEnabled: !isActive`
- `startTour(gardenId)` → always navigates to `/(tabs)/` first (handles Profile relaunch)

## RN 0.88 TypeScript note
- `useRef<View>(null)` gives wrong type (function component, not instance)
- Use `React.ElementRef<typeof View>` / `React.ElementRef<typeof ScrollView>` for ref instance types
- This is required for `measureInWindow` and `scrollTo` to typecheck

## Dependencies added
- `@react-native-async-storage/async-storage` (expo install)
