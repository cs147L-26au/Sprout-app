import catalog from "../../server/data/curated-restaurants.json";
import categoryLabels from "./restaurantCategories.json";

// Until membership is implemented, Home previews the curated restaurant list.
// Import only catalog data, never the server service or its credentials.
export const homeGardens = catalog.restaurants.map(restaurant => ({
  id: restaurant.id,
  name: restaurant.name,
  categories: restaurant.categories.map(category =>
    categoryLabels[category as keyof typeof categoryLabels]).join(" · "),
  price: restaurant.priceTier === null ? "" : "$".repeat(restaurant.priceTier),
}));

// Feed content remains sample UI data; its source names come from the catalog.
export const sampleCoffeeGarden = catalog.restaurants.find(restaurant => restaurant.categories.includes("coffee"));
export const sampleTeaGarden = catalog.restaurants.find(restaurant => restaurant.categories.includes("boba"));
