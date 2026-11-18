import catalog from './data/curated-restaurants.json' with { type: 'json' };
import type { Restaurant, RestaurantCategory } from '../src/types/restaurant.ts';

// Reuse the frontend's data contract, rather than maintaining a second Restaurant type.
export type CatalogEntry = Pick<Restaurant, 'id' | 'geoapifyPlaceId' | 'name' | 'coordinates'> & {
  categories: RestaurantCategory[];
};
export type RestaurantList = { restaurants: Restaurant[]; attribution: string };

// JSON categories are strings; check them before treating them as Sprout categories.
function category(value: string): RestaurantCategory {
  switch (value) {
    case 'coffee':
    case 'food':
    case 'bakery':
    case 'boba':
    case 'dessert':
      return value;
    default: throw new Error(`Unknown catalog category: ${value}`);
  }
}
const catalogEntries: CatalogEntry[] = catalog.restaurants.map((entry) => ({
  ...entry, categories: entry.categories.map(category),
}));

// API responses are unknown at runtime, even when our own code uses TypeScript.
function record(value: unknown): Record<string, unknown> {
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
  const features = record(data).features;
  const detail = Array.isArray(features)
    ? features.find((feature: unknown) => record(record(feature).properties).feature_type === 'details')
    : undefined;
  const p = record(record(detail).properties);
  const name = nullableString(p.name);

  // The request selects the saved place ID; validate the returned live fields.
  if (!name || typeof p.lat !== 'number' || !Number.isFinite(p.lat) || Math.abs(p.lat) > 90 ||
      typeof p.lon !== 'number' || !Number.isFinite(p.lon) || Math.abs(p.lon) > 180) {
    throw new RestaurantProviderError();
  }
  // Allow small map corrections, but reject a result at a different location.
  // 0.001 degrees is roughly 90–110 meters per axis around Palo Alto.
  if (Math.abs(p.lat - entry.coordinates.latitude) > 0.001 ||
      Math.abs(p.lon - entry.coordinates.longitude) > 0.001) {
    throw new RestaurantProviderError();
  }
  const contact = record(p.contact);
  return {
    id: entry.id,
    geoapifyPlaceId: entry.geoapifyPlaceId,
    name,
    coordinates: { latitude: p.lat, longitude: p.lon },
    address: {
      formatted: nullableString(p.formatted),
      street: nullableString(p.street),
      houseNumber: nullableString(p.housenumber),
      city: nullableString(p.city),
      state: nullableString(p.state),
      postcode: nullableString(p.postcode),
      country: nullableString(p.country),
      countryCode: nullableString(p.country_code),
    },
    geoapifyCategories: Array.isArray(p.categories) ? p.categories.filter((v: unknown): v is string => typeof v === 'string') : [],
    details: {
      cuisine: nullableString(record(p.catering).cuisine),
      openingHours: nullableString(p.opening_hours),
      website: nullableString(p.website) ?? nullableString(contact.website),
      phone: nullableString(contact.phone),
    },
    curated: {
      categories: entry.categories,
      // These fields remain in the response contract, but have no data source yet.
      priceTier: null,
      photo: null,
    },
  };
}

// These optional inputs let tests use fake responses and time, without API calls.
type ServiceOptions = {
  apiKey: string;
  fetchImpl?: (url: URL, options: { signal: AbortSignal }) => Promise<{
    ok: boolean; json: () => Promise<unknown>;
  }>;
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
  cacheTtlMs = 5 * 60 * 1000,
  timeoutMs = 10_000,
}: ServiceOptions) {
  let cached: RestaurantList | undefined;
  let expiresAt = 0;
  let pending: Promise<RestaurantList> | undefined;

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

  async function refresh(): Promise<RestaurantList> {
    const restaurants: Restaurant[] = [];
    // At most three concurrent provider requests; retain catalog order.
    for (let i = 0; i < entries.length; i += 3) {
      const batch = await Promise.allSettled(entries.slice(i, i + 3).map(fetchRestaurant));
      for (const result of batch) {
        if (result.status === 'rejected') throw new RestaurantProviderError();
        restaurants.push(result.value);
      }
    }
    // Cache only a complete, successful catalog. A failed refresh can be retried.
    const result = { restaurants, attribution: catalog.source.attribution };
    cached = result;
    expiresAt = now() + cacheTtlMs;
    return result;
  }

  return async function getRestaurants(): Promise<RestaurantList> {
    if (cached && now() < expiresAt) return cached;
    // Simultaneous callers share one refresh, including the first request.
    if (!pending) {
      pending = refresh().finally(() => { pending = undefined; });
    }
    return pending;
  };
}
