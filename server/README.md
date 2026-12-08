# Sprout backend

Small TypeScript backend, separate from the Expo application. Use the repo's
Node 22.23.3 version and run `npm install` from the repository root.
Node runs these TypeScript files directly; no build step or server framework is needed.
Execution does not check types, so run `npm run typecheck` before committing.

## Code structure

- `index.ts`: starts the server and handles shutdown.
- `config.ts`: loads the private API key and validates environment settings.
- `app.ts`: handles HTTP routes and status codes.
- `restaurants.ts`: reads the catalog, fetches Geoapify details, converts them to
  the shared `Restaurant` type, and caches successful results.
- `restaurantFilters.ts`: validates query parameters and filters/sorts cached results by distance.
- `restaurants.test.ts`: tests responses, failures, caching, and routes using a fake provider.
- `data/curated-restaurants.json`: the selected places and their Geoapify IDs.

The small `server/package.json` selects ES modules only. Install dependencies
and run commands from the root; there is no separate server install.
`server/tsconfig.json` checks Node code independently of Expo. The shared
`src/types/restaurant.ts` is imported as a type only, with no frontend runtime code.

## Local setup

1. Copy `server/.env.example` to `server/.env` if the latter does not exist.
2. Set `GEOAPIFY_API_KEY` in `server/.env` to your Geoapify project key.
3. From the repository root, run `npm run server`.
4. Open http://127.0.0.1:3001/health. Expect `{"status":"ok"}`.

Run Expo separately with `npm start`. Restart the backend after changing its
files or environment. The local `.env` is ignored by Git; only the blank example
is shared with teammates. Each teammate configures their own local environment.
Deployment can supply environment variables directly without an `.env` file.

## Configuration

- `GEOAPIFY_API_KEY`: required, server-only. Never put it in `src/`, Expo config,
  an `EXPO_PUBLIC_` variable, logs, or API responses.
- `PORT`: defaults to `3001`; must be between 1 and 65535.
- `HOST`: defaults to `127.0.0.1` for local development. Later, testing from a
  physical phone can use `0.0.0.0` and the computer's LAN address on the same network.
  The phone's localhost refers to the phone, not the computer. Expo's tunnel does
  not expose this separate backend.

## Deployment (Render)

Preview and store builds run on real phones, where `localhost` is the phone itself,
so they need the API hosted publicly.

The existing free Render service is `https://sprout-restaurant-api.onrender.com`:

- [Render dashboard](https://dashboard.render.com/web/srv-dcbl918m7kps73d6ao6g)
- [Health endpoint](https://sprout-restaurant-api.onrender.com/health)
- [Restaurants with distances](https://sprout-restaurant-api.onrender.com/restaurants?latitude=37.4275&longitude=-122.1697)

It deploys automatically from the GitHub repository's `main` branch, runs
`node server/index.ts` with Node 22.23.3 and `HOST=0.0.0.0`, and stores
`GEOAPIFY_API_KEY` only in the service environment. Render supplies `PORT`.
The EAS `preview` environment uses this origin. To update its URL:

```sh
npx eas-cli env:set --environment preview --name EXPO_PUBLIC_RESTAURANT_API_URL --value https://sprout-restaurant-api.onrender.com --visibility plaintext --non-interactive
```

`.env.local` is ignored by Git and is not uploaded to EAS builds. Rebuild the
preview app after changing this variable: `EXPO_PUBLIC_` values are embedded at
build time. Store builds use the separate EAS `production` environment.

`render.yaml` at the repository root provides a blueprint for recreating the
service if needed; the existing service was created directly. For a new service:

1. In Render, choose **New > Blueprint** and select this GitHub repository.
2. When prompted, enter `GEOAPIFY_API_KEY`. Render supplies `PORT`; the blueprint sets `HOST=0.0.0.0`.
3. After deploying, open `https://<service>.onrender.com/health` and expect `{"status":"ok"}`.
4. Set `EXPO_PUBLIC_RESTAURANT_API_URL` to that origin (no trailing slash) in the EAS
   environment for the build profile, e.g.
   `eas env:set --environment preview --name EXPO_PUBLIC_RESTAURANT_API_URL --value https://<service>.onrender.com --visibility plaintext`.
   `.env.local` is ignored by Git and is not uploaded to EAS builds.
5. Rebuild: `EXPO_PUBLIC_` values are embedded at build time.

Free Render services sleep when idle, so the first request after a pause can take
about a minute.

## Endpoints

- `GET /health`: server health only; does not call Geoapify or validate the key.
- `GET /restaurants`: fetches the curated catalog through Geoapify Place Details.

From the repository root, start `npm run server`, then test:

```sh
curl http://127.0.0.1:3001/restaurants
```

The response is `{ "restaurants": [...], "attribution": "..." }`. Each restaurant
matches `src/types/restaurant.ts`: provider name, coordinates, address,
and contact/opening-hour details, alongside the stable Sprout ID. The `curated`
object contains catalog-supplied `categories`, `priceTier`, and `photo`.
The only category field is `curated.categories`; provider categories are not returned.
There is no cuisine field. Price and photo start as null until the team selects their values.
Unavailable optional values are null. Raw provider data and credentials are not returned.
The saved Geoapify ID is used for lookup and preserved in the response. Returned
coordinates must be within 0.001 degrees per axis of the reference location; this
allows small map corrections while rejecting distant results. A restaurant that
moves farther requires a catalog update.

### Category and distance filters

```sh
curl 'http://127.0.0.1:3001/restaurants?category=coffee&latitude=37.44&longitude=-122.16&radiusMeters=5000'
```

| Parameter | Behavior |
| --- | --- |
| `category` | Optional single category: `coffee`, `food`, `bakery`, `boba`, or `dessert`. Omit or use `all` for all categories. Matches Sprout curated categories. |
| `latitude`, `longitude` | Optional pair. Latitude ranges from -90 to 90; longitude from -180 to 180. Providing both enables nearest-first sorting. |
| `radiusMeters` | Optional positive radius, inclusive of its boundary. Requires both coordinates. Omit to include all distances. |

Each returned restaurant has an additional `distanceMeters` field: straight-line
surface distance calculated with the Haversine formula from live provider coordinates,
not driving distance or travel time. Without an origin it is null, and results keep
catalog order. Equal distances also keep catalog order. Distances are not rounded
before filtering or sorting. No matches returns 200 with an empty restaurant array.

Blank, repeated, unknown, non-numeric, or invalid parameters return 400 before any
provider fetch. Filtering happens on a copy of the cached full catalog, so changing
filters does not alter other requests or cause additional provider calls while the
cache is fresh. The original restaurant fields and attribution remain unchanged.
Unsupported methods return 405, and unknown paths return 404. Discover consumes this endpoint using `EXPO_PUBLIC_RESTAURANT_API_URL`.

A cold or expired request performs one Geoapify lookup per restaurant (currently 11),
with at most three concurrent lookups and a 10-second timeout per lookup. Successful
results are cached in memory for five minutes; simultaneous requests share a refresh.
Restart the server to clear the cache or reload catalog edits. If any lookup fails,
the entire request returns 502 with a safe message; partial results are not cached
and expired data is not served. Unexpected internal errors return a generic 500.
The health endpoint remains independent of these failures.

The same backend runs locally and on Render. Provider data comes from the
[Geoapify Place Details API](https://apidocs.geoapify.com/docs/place-details/).

Run backend tests (mocked provider, no API credits used):

```sh
npm run test:server
npm run typecheck:server
```

## Curated restaurant selection

11 places selected to cover coffee, food, bakery, boba, and dessert in Palo Alto, outside the Stanford University campus. The catalog [data/curated-restaurants.json](data/curated-restaurants.json) stores `id`, `geoapifyPlaceId`, reference `name` and `coordinates`, filter `categories`, and curated `priceTier` and `photo` (catalog schema version 3). Names and coordinates are selection references; API responses use the live provider values. Addresses, contact details, and hours are fetched rather than stored in the catalog. This is a selection manifest, not an API response or a list of existing gardens.

| Place | Branch / area | Sprout categories |
| --- | --- | --- |
| Blue Bottle Coffee | University Avenue, Palo Alto | coffee |
| Joe & The Juice | Hamilton Avenue, Palo Alto | coffee |
| Ramen Nagi | Bryant Street, Palo Alto | food |
| Wild Seed | Town & Country Village | food |
| Sushi House | Town & Country Village | food |
| Philz Coffee | Forest Avenue, Palo Alto | coffee |
| Manresa Bread | Town & Country Village | bakery |
| Antoine's Cookie Shop | Town & Country Village | bakery, dessert |
| Boba Guys | Town & Country Village | boba |
| Goodthing | Ramona Street, Palo Alto | coffee |
| The Penny Ice Creamery | Town & Country Village | dessert |

### Verification and data limits

Each saved Places API ID was successfully queried through Place Details. The returned OSM type and ID, name, and coordinates matched the search result. Place Details can return a different encoded place_id for the same underlying feature; the catalog preserves the search ID that was actually tested.

Response addresses come from Geoapify, including shopping-center addresses that may omit a unit number. They are not manually corrected delivery addresses. A successful lookup confirms the provider record, not current operating hours or business status. Photo and price tier are curated rather than fetched. They are initially null; no prices or photo references have been invented. Categories are Sprout editorial choices. No distance is persisted because it depends on the search origin.

### Supporting location references

- [Blue Bottle — Palo Alto location record](https://eservices.sccgov.org/FacilityInspection/Home/ShowDetail/PR0307869)
- [Joe & The Juice — Hamilton Avenue](https://paloalto.org/directory/cafes/joe-and-the-juice-hamilton-avenue/)
- [Ramen Nagi — Palo Alto location record](https://eservices.sccgov.org/FacilityInspection/Home/ShowDetail/PR0302248)
- [Town & Country tenant directory](https://tandcvillage.com/shops-restaurants/)
- [Philz — Forest Avenue](https://philzcoffee.com/locations/forest-ave)
- [Goodthing Coffee — 532 Ramona Street](https://eservices.sccgov.org/FacilityInspection/Home/ShowDetail/PR0426335); its Geoapify search ID was verified through Place Details.

Place data: [Geoapify](https://www.geoapify.com/), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License. Preserve attribution when displaying provider data in the app.

No endpoints, screens, garden records, or automatic refresh behavior are implemented by this catalog.

### Curated display fields

- `priceTier`: 1 ($), 2 ($$), 3 ($$$), or null when unknown.
- `photo`: null, or a photo reference matching `RestaurantPhoto` in the shared types.
  Use `{ "kind": "asset", "assetKey": "...", "alt": "...", "attribution": null,
  "sourceUrl": null }` for a bundled image, or replace `assetKey` with `url` and
  use `kind: "remote"` for a hosted image. Populate attribution/source when applicable.

The frontend will resolve bundled asset keys later. No images are added or downloaded
by this data-structure change. Categories still drive category filtering, and live
Geoapify coordinates still drive distance filtering and sorting. Restart the backend
after editing catalog values to reload the catalog and clear the cached responses.

### Master category list

`src/data/restaurantCategories.json` is the single list of supported category IDs and
labels: coffee (Coffee), food (Food), bakery (Bakery), boba (Boba), dessert (Dessert).
The TypeScript category type, catalog validation, and API query validation all derive
from it. Each catalog business stores one or more IDs from this list. `all` is only
a query option, never a business category. Categories replace the separate cuisine field.
To add a category, edit the master list and assign its ID to the relevant businesses.
