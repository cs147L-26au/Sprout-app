import type { RestaurantCategory, RestaurantCoordinates, RestaurantSearchResult, Restaurant } from '../src/types/restaurant.ts';
import { isRestaurantCategory, type RestaurantList } from './restaurants.ts';
import categoryLabels from '../src/data/restaurantCategories.json' with { type: 'json' };

export type RestaurantFilters = {
  category?: RestaurantCategory;
  origin?: RestaurantCoordinates;
  radiusMeters?: number;
};
// Distance belongs to this request, never to the cached restaurant record.
export type FilteredRestaurantList = {
  restaurants: (Restaurant & Pick<RestaurantSearchResult, 'distanceMeters'>)[];
  attribution: string;
};

export class InvalidRestaurantQuery extends Error {}

export function parseRestaurantFilters(params: URLSearchParams): RestaurantFilters {
  const allowed = ['category', 'latitude', 'longitude', 'radiusMeters'];
  for (const key of params.keys()) {
    if (!allowed.includes(key)) throw new InvalidRestaurantQuery(`Unknown query parameter: ${key}`);
    if (params.getAll(key).length !== 1) throw new InvalidRestaurantQuery(`Provide ${key} only once.`);
  }

  const filters: RestaurantFilters = {};
  const category = params.get('category');
  if (category !== null && category !== 'all') {
    if (!isRestaurantCategory(category)) {
      throw new InvalidRestaurantQuery(`category must be all or one of: ${Object.keys(categoryLabels).join(', ')}.`);
    }
    filters.category = category;
  }

  // Reject blank, non-decimal, infinite, and out-of-range values before fetching data.
  function number(key: string, min: number, max: number): number | undefined {
    const value = params.get(key);
    if (value === null) return undefined;
    if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) ||
        !Number.isFinite(Number(value)) || Number(value) < min || Number(value) > max) {
      throw new InvalidRestaurantQuery(`${key} must be a number between ${min} and ${max}.`);
    }
    return Number(value);
  }
  const latitude = number('latitude', -90, 90);
  const longitude = number('longitude', -180, 180);
  if ((latitude === undefined) !== (longitude === undefined)) {
    throw new InvalidRestaurantQuery('Provide latitude and longitude together.');
  }
  if (latitude !== undefined && longitude !== undefined) filters.origin = { latitude, longitude };
  const radius = number('radiusMeters', 0, Number.MAX_VALUE);
  if (radius !== undefined) {
    if (!filters.origin) throw new InvalidRestaurantQuery('radiusMeters requires latitude and longitude.');
    if (radius <= 0) throw new InvalidRestaurantQuery('radiusMeters must be greater than zero.');
    filters.radiusMeters = radius;
  }
  return filters;
}

// Haversine distance over the Earth's surface; not driving distance or travel time.
export function distanceMeters(from: RestaurantCoordinates, to: RestaurantCoordinates): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDifference = radians(to.latitude - from.latitude);
  const longitudeDifference = radians(to.longitude - from.longitude);
  const a = Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) *
    Math.sin(longitudeDifference / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, a))));
}

export function filterRestaurants(list: RestaurantList, filters: RestaurantFilters): FilteredRestaurantList {
  // Create new objects/arrays so one user's filters never change the shared cache.
  let restaurants = list.restaurants
    .filter((restaurant) => !filters.category || restaurant.curated.categories.includes(filters.category))
    .map((restaurant) => ({
      ...restaurant,
      distanceMeters: filters.origin ? distanceMeters(filters.origin, restaurant.coordinates) : null,
    }));
  if (filters.radiusMeters !== undefined) {
    const radius = filters.radiusMeters;
    restaurants = restaurants.filter((restaurant) => restaurant.distanceMeters !== null && restaurant.distanceMeters <= radius);
  }
  if (filters.origin) {
    // Equal distances retain catalog order. Keep full precision for radius boundaries.
    restaurants.sort((a, b) => a.distanceMeters! - b.distanceMeters!);
  }
  return { restaurants, attribution: list.attribution };
}
