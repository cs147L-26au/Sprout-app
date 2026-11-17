/** Sprout's normalized data contract, not the raw Geoapify GeoJSON response. */
export type RestaurantCategory = 'coffee' | 'food' | 'bakery' | 'boba' | 'dessert';

/** Curated price labels: 1 = $, 2 = $$, 3 = $$$. */
export type RestaurantPriceTier = 1 | 2 | 3;

export type RestaurantCoordinates = {
  latitude: number;
  longitude: number;
};

export type RestaurantAddress = {
  formatted: string | null;
  street: string | null;
  houseNumber: string | null;
  city: string | null;
  state: string | null;
  postcode: string | null;
  country: string | null;
  countryCode: string | null;
};

/** Serializable photo references; bundled asset keys resolve in the UI later. */
export type RestaurantPhoto = (
  | { kind: 'asset'; assetKey: string }
  | { kind: 'remote'; url: string }
) & {
  alt: string;
  attribution: string | null;
  sourceUrl: string | null;
};

export type RestaurantDetails = {
  /** Preserve Geoapify's cuisine string until display formatting is implemented. */
  cuisine: string | null;
  /** Raw opening-hours expression; not a computed open/closed status. */
  openingHours: string | null;
  website: string | null;
  phone: string | null;
};

export type Restaurant = {
  /** Stable Sprout ID. Use this for app references and future garden links. */
  id: string;
  /** Geoapify place_id used to request provider details. */
  geoapifyPlaceId: string;
  name: string;
  coordinates: RestaurantCoordinates;
  address: RestaurantAddress;
  /** Provider category identifiers; an empty array means none are known. */
  geoapifyCategories: string[];
  /** null means details have not been fetched. Individual nulls mean unknown. */
  details: RestaurantDetails | null;
  /** App-managed metadata, maintained separately from provider responses. */
  curated: {
    /** Discover filters. "All" is a UI filter, not a restaurant category. */
    categories: RestaurantCategory[];
    priceTier: RestaurantPriceTier | null;
    photo: RestaurantPhoto | null;
  };
};

/** Distance varies by query origin and is not persistent restaurant metadata. */
export type RestaurantSearchResult = {
  restaurant: Restaurant;
  distanceMeters: number | null;
};

// Missing provider values normalize to null, never invented defaults.
// Garden memberships, polls, discussions, and user activity belong in other models.
// These types do not validate API responses; runtime validation belongs in the adapter.
