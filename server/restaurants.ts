import categoryLabels from '../src/data/restaurantCategories.json' with { type: 'json' };
import catalog from './data/curated-restaurants.json' with { type: 'json' };
import type { Restaurant, RestaurantCategory } from '../src/types/restaurant.ts';

const CACHE_DURATION_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;
const REQUESTS_PER_BATCH = 3;

// The small saved catalog selects which restaurants we fetch.
export type CatalogEntry = {
  id: string;
  geoapifyPlaceId: string;
  name: string;
  coordinates: Restaurant['coordinates'];
  categories: RestaurantCategory[];
  priceTier: Restaurant['curated']['priceTier'];
  photo: Restaurant['curated']['photo'];
};

export type RestaurantList = {
  restaurants: Restaurant[];
  attribution: string;
};

// Both catalog validation and request filters use this same master list.
export function isRestaurantCategory(value: string): value is RestaurantCategory {
  return Object.hasOwn(categoryLabels, value);
}
const catalogEntries: CatalogEntry[] = catalog.restaurants.map((entry) => {
  const priceTier = entry.priceTier;
  if (priceTier !== null && priceTier !== 1 && priceTier !== 2 && priceTier !== 3 && priceTier !== 4) {
    throw new Error(`Unknown catalog price tier: ${priceTier}`);
  }
  return {
    ...entry,
    priceTier,
    categories: entry.categories.map((value) => {
      if (!isRestaurantCategory(value)) throw new Error(`Unknown catalog category: ${value}`);
      return value;
    }),
  };
});

// API responses are unknown at runtime, even when our own code uses TypeScript.
function asObject(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}
function nullableString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

export class RestaurantProviderError extends Error {
  constructor() {
    super('Restaurant information is temporarily unavailable. Please try again.');
  }
}

/** Normalize only known fields; never forward raw provider objects or credentials. */
export function normalizeRestaurant(entry: CatalogEntry, data: unknown): Restaurant {
  const features = asObject(data).features;
  if (!Array.isArray(features)) throw new RestaurantProviderError();

  const detail = features.find((feature: unknown) => {
    const properties = asObject(asObject(feature).properties);
    return properties.feature_type === 'details';
  });
  const properties = asObject(asObject(detail).properties);
  const name = nullableString(properties.name);

  // The request selects the saved place ID; validate the returned live fields.
  if (!name || typeof properties.lat !== 'number' || !Number.isFinite(properties.lat) || Math.abs(properties.lat) > 90 ||
      typeof properties.lon !== 'number' || !Number.isFinite(properties.lon) || Math.abs(properties.lon) > 180) {
    throw new RestaurantProviderError();
  }
  // Allow small map corrections, but reject a result at a different location.
  // 0.001 degrees is roughly 90–110 meters per axis around Palo Alto.
  if (Math.abs(properties.lat - entry.coordinates.latitude) > 0.001 ||
      Math.abs(properties.lon - entry.coordinates.longitude) > 0.001) {
    throw new RestaurantProviderError();
  }
  const contact = asObject(properties.contact);
  return {
    id: entry.id,
    geoapifyPlaceId: entry.geoapifyPlaceId,
    name,
    coordinates: { latitude: properties.lat, longitude: properties.lon },
    address: {
      formatted: nullableString(properties.formatted),
      street: nullableString(properties.street),
      houseNumber: nullableString(properties.housenumber),
      city: nullableString(properties.city),
      state: nullableString(properties.state),
      postcode: nullableString(properties.postcode),
      country: nullableString(properties.country),
      countryCode: nullableString(properties.country_code),
    },
    details: {
      openingHours: nullableString(properties.opening_hours),
      website: nullableString(properties.website) ?? nullableString(contact.website),
      phone: nullableString(contact.phone),
    },
    curated: {
      categories: entry.categories,
      // These display fields are maintained by the team, not supplied by Geoapify.
      priceTier: entry.priceTier,
      photo: entry.photo,
    },
  };
}

// Only the response fields we use. Naming this keeps the options readable.
type ProviderResponse = {
  ok: boolean;
  json(): Promise<unknown>;
};
type FetchPlaces = (url: URL, options: { signal: AbortSignal }) => Promise<ProviderResponse>;

// Startup supplies only apiKey. Tests can replace the network, catalog, and clock.
type ServiceOptions = {
  apiKey: string;
  fetchImpl?: FetchPlaces;
  entries?: CatalogEntry[];
  now?: () => number;
  cacheTtlMs?: number;
  timeoutMs?: number;
};

export function createRestaurantService({
  apiKey,
  fetchImpl = fetch,
  entries = catalogEntries,
  now = Date.now,
  cacheTtlMs = CACHE_DURATION_MS,
  timeoutMs = REQUEST_TIMEOUT_MS,
}: ServiceOptions) {
  // The cache holds completed data; the pending request holds work still in progress.
  let cache: { data: RestaurantList; expiresAt: number } | undefined;
  let pendingRequest: Promise<RestaurantList> | undefined;

  // 1. Fetch and normalize one restaurant.
  async function fetchRestaurant(entry: CatalogEntry): Promise<Restaurant> {
    const url = new URL('https://api.geoapify.com/v2/place-details');
    url.search = new URLSearchParams({ id: entry.geoapifyPlaceId, features: 'details', apiKey }).toString();
    try {
      const response = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!response.ok) throw new RestaurantProviderError();
      return normalizeRestaurant(entry, await response.json());
    } catch {
      // Provider errors may contain the URL/key. Replace rather than forward them.
      throw new RestaurantProviderError();
    }
  }

  // 2. Load the complete list, then save it in the cache.
  async function refresh(): Promise<RestaurantList> {
    const restaurants: Restaurant[] = [];
    // At most three concurrent provider requests; retain catalog order.
    for (let i = 0; i < entries.length; i += REQUESTS_PER_BATCH) {
      // Wait for the whole batch, even if one lookup fails.
      const batch = await Promise.allSettled(entries.slice(i, i + REQUESTS_PER_BATCH).map(fetchRestaurant));
      for (const result of batch) {
        if (result.status === 'rejected') throw new RestaurantProviderError();
        restaurants.push(result.value);
      }
    }
    // Cache only a complete, successful catalog. A failed refresh can be retried.
    const result = { restaurants, attribution: catalog.source.attribution };
    cache = { data: result, expiresAt: now() + cacheTtlMs };
    return result;
  }

  // 3. This is the function app.ts calls for each request.
  return async function getRestaurants(): Promise<RestaurantList> {
    // Fresh data: no Geoapify requests needed.
    if (cache && now() < cache.expiresAt) return cache.data;

    // Another caller is already refreshing: share its result.
    if (pendingRequest) return pendingRequest;

    // No fresh data and no refresh in progress: start one.
    pendingRequest = refresh();
    try {
      return await pendingRequest;
    } finally {
      // Clear this on success AND failure, so later requests can refresh or retry.
      pendingRequest = undefined;
    }
  };
}
