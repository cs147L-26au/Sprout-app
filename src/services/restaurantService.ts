import type { Restaurant } from '../types/restaurant';

// Fixed demo origin near Stanford Main Quad; not the device's GPS location.
export const STANFORD_ORIGIN = { latitude: 37.4275, longitude: -122.1697 } as const;
export type DiscoverBusiness = Restaurant & { distanceMeters: number };
export type BusinessList = { restaurants: DiscoverBusiness[]; attribution: string };

/** The private Geoapify key stays on the restaurant server. */
export async function fetchBusinesses(baseUrl: string, signal?: AbortSignal): Promise<BusinessList> {
  if (!baseUrl.trim()) throw new Error('Business details are unavailable. Please try again later.');
  const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/restaurants?latitude=${STANFORD_ORIGIN.latitude}&longitude=${STANFORD_ORIGIN.longitude}`, { signal });
  if (!response.ok) throw new Error('Could not load business details. Please try again.');
  const data = await response.json();
  if (!data || !Array.isArray(data.restaurants) || typeof data.attribution !== 'string' ||
      !data.restaurants.every((r: DiscoverBusiness) => r && Number.isFinite(r.distanceMeters) && r.distanceMeters >= 0 && typeof r.id === 'string' &&
        typeof r.name === 'string' && r.address &&
        (r.address.formatted === null || typeof r.address.formatted === 'string') &&
        r.curated && Array.isArray(r.curated.categories) && r.curated.categories.every(c => typeof c === 'string') &&
        (r.details === null || (r.details && ['openingHours', 'phone', 'website'].every(key => {
          const value = r.details![key as keyof NonNullable<Restaurant['details']>];
          return value === null || typeof value === 'string';
        }))))) {
    throw new Error('Business details are temporarily unavailable.');
  }
  return data;
}
