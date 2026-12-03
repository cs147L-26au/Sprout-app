# Frontend visual checks

Branch: `codex/frontend-visual-changes`

Reference: [Sprout / CS147](https://www.figma.com/design/11sCcLKXr4M45BCoKbEJ2h/Sprout---CS147?node-id=1515-4277).
The repository did not contain `DESIGN_SYSTEM.md`; the supplied `/Users/cindy/Desktop/DESIGN_SYSTEM.md` was used. Explicit requested changes take precedence over older Figma frames.

## Implemented behavior

- `src/theme.ts` owns semantic colors, type, radii, spacing, responsive plot geometry and popup timing. Existing theme entry points re-export these tokens.
- Home garden names truncate to one line. Shared text and input components cap accessibility scaling at 1.3 while preserving nested text inheritance.
- Join, Joined and category/filter chips use radius 8. Joined opens Notifications / Leave garden; leaving requires confirmation.
- The Garden card contains the 4 × 3 plot grid, separator and collection link. The collection count comes from the garden's data.
- Following the clarified Cafe Camille flow, tapping a plot opens a floating preview. Poll/discussion previews offer an explicit action to open their detail page. Bloom previews show a short owner note when supplied; “See the full story” expands the note and available history inside the popup.
- Popups use radius 28, 10-point side/bottom offsets, a 220 ms fade with the scrim, and outside-tap dismissal.

## Width and text checks

The actual screen/component modules were rendered with React Native Web in an isolated temporary harness, using Host Grotesk, deterministic fixtures, long restaurant names, and font scales 1.0 and 1.3. No application dependencies were changed for this harness.

At **375, 402 and 430 points**, checked Home, Discover, Garden, Your gardens, Collection, Poll, Discussion, Seed tray, Activity, Profile, authentication screens, suggestion sheet, seed-sent alert, Joined menu, leave confirmation, plant previews, expanded bloom story and tour. Scrollable screens were checked at the top and bottom.

There were 216 captured states. The 210 non-tour states had no detected visible glyph overflow or text overlap. Six tour states were rerun after fixing a web-harness global; they had no runtime errors. Their overlap warnings referred to Profile text hidden behind the tour card and were visually reviewed as intentional occlusion. No font sizes were reduced to fix layout.

| Screen width | Plot square | Sprite scale | Full sprite, including soil | Minimum surrounding space |
| --- | --- | --- | --- | --- |
| 375 | 71.25 | 3 | 39 × 48 | 11.625 |
| 402 | 78 | 4 | 52 × 64 | 7 |
| 430 | 85 | 4 | 52 × 64 | 10.5 |

A native iPhone 17 Pro simulator spot check confirmed the updated Garden layout, arrow-free Joined button and plant preview popup. The full width/font matrix uses the web harness; it is not a substitute for physical-device Dynamic Type, Display Zoom or keyboard testing. A transient network error appeared in the simulator; cached garden content remained available.

Temporary screenshots and raw reports are in `/private/tmp/sprout-visual-qa/`.

## Image sizing correction

The initial web checks missed a native image regression: React Native supplies bundled images with intrinsic width/height, so setting `width` and `aspectRatio` alone retained the asset's original height. This produced oversized, heavily cropped photos on Home and Discover.

All restaurant/bloom photos now use `Photo`: a clipped layout frame with an absolutely positioned image whose width **and** height explicitly fill the frame. The frame owns the aspect ratio, so asset dimensions cannot expand or overlap the card. Garden headers, list/feed thumbnails and popup photos share this behavior.

The oversized Discover photo was reproduced, and corrected Discover and Home photos were visually confirmed in the native iPhone simulator. A targeted harness now models native bundled-image dimensions. It passed 24 combinations of Home, Discover, Your gardens and Garden at 375/402/430 points and font scales 1.0/1.3, checking that each image matches its frame. Home photos remain 150 × 112; Discover and Garden photos scale by their theme aspect ratios. The targeted report is `image-report.json` in the temporary QA directory. Typecheck and whitespace checks also passed after this correction.

## Code checks

- `npm run typecheck` passed.
- `npm run test:home` passed: 17 tests.
- `git diff --check` passed.
- Expo iOS export completed successfully.
- Responsive geometry and required color values were checked directly.

## Remaining Figma differences and limits

- Current garden data does not supply owner stories or bloom photos. Optional `ownerStory` / `photoUrl` fields are supported and verified with fixtures, but live blooms use the existing sprite fallback and have no owner-note preview until content is supplied. No Cafe Camille text was attributed to a real business, and no database schema/content was changed.
- Existing restaurant photos and flower sprites differ from the fictional Figma content. The current collection uses the existing bloom assets.
- The existing navigation architecture hides the floating tab bar on pushed Garden/detail screens; those Figma screens show it. Glass appearance still needs physical-device tuning.
- Notifications in the Joined menu persist a local preference. Push-notification delivery is outside this frontend change.
