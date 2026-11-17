# Sprout backend

Minimal local Node.js server, separate from the Expo application. Use the repo's
Node 22.23.3 version. No additional dependencies are required.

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

## Current scope

Only `GET /health` exists. It checks that the server starts with a configured key;
it does not validate the key with Geoapify or make any billable provider calls.
Other paths return 404 and unsupported health methods return 405.

Restaurant requests, response normalization, frontend integration, and deployment
are separate next steps. This server is currently a local development scaffold.

## Curated restaurant selection

11 places selected to cover coffee, food, bakery, boba, and dessert around Stanford and Palo Alto. The catalog [data/curated-restaurants.json](data/curated-restaurants.json) contains the exact Geoapify place IDs, coordinates, stable Sprout IDs, and verification timestamps. This is a selection manifest, not an API response or a list of existing gardens.

| Place | Branch / area | Sprout categories |
| --- | --- | --- |
| Coupa Café | Green Library, Stanford | coffee |
| CoHo | Tresidder, Stanford | coffee |
| The Axe & Palm | Old Union, Stanford | food |
| Wild Seed | Town & Country Village | food |
| Sushi House | Town & Country Village | food |
| Philz Coffee | Forest Avenue, Palo Alto | coffee |
| Manresa Bread | Town & Country Village | bakery |
| Antoine's Cookie Shop | Town & Country Village | bakery, dessert |
| Boba Guys | Town & Country Village | boba |
| Zero& | Stanford Shopping Center | boba |
| The Penny Ice Creamery | Town & Country Village | dessert |

### Verification and data limits

Each saved Places API ID was successfully queried through Place Details. The returned OSM type and ID, name, and coordinates matched the search result. Place Details can return a different encoded place_id for the same underlying feature; the catalog preserves the search ID that was actually tested.

Addresses are preserved from Geoapify, including campus-wide or shopping-center addresses that may omit a unit number. They are not manually corrected delivery addresses. A successful lookup confirms the provider record, not current operating hours or business status. Photos and price tiers are intentionally null. Categories are Sprout editorial choices. No distance is persisted because it depends on the search origin.

### Supporting location references

- [Coupa locations — Green Library](https://www.coupacafe.com/Locations/)
- [Stanford campus dining — CoHo](https://familyweekend.stanford.edu/campus-dining-options)
- [Stanford — The Axe & Palm](https://rde.stanford.edu/dining-hospitality/axe-palm)
- [Town & Country tenant directory](https://tandcvillage.com/shops-restaurants/)
- [Philz — Forest Avenue](https://philzcoffee.com/locations/forest-ave)
- Zero& selection is based on its verified Geoapify record at Stanford Shopping Center.

Place data: [Geoapify](https://www.geoapify.com/), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License. Preserve attribution when displaying provider data in the app.

No endpoints, screens, garden records, or automatic refresh behavior are implemented by this catalog.
