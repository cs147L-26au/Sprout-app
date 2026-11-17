import type { GardenPreview, PlantPreview } from "../types/navigation";

// Fictional fixtures for checking navigation; not live restaurant information.
export const gardens: GardenPreview[] = [
  { id: "cafe-camille", name: "Café Camille", pollId: "halloween-menu", discussionId: "seasonal-soup" },
  { id: "bloom-kitchen", name: "Bloom Kitchen", pollId: "winter-soup", discussionId: "sunday-brunch" },
];

export const polls: PlantPreview[] = [
  { id: "halloween-menu", gardenId: "cafe-camille", title: "What was your favorite Halloween menu item?" },
  { id: "winter-soup", gardenId: "bloom-kitchen", title: "Which winter soup should we add?" },
];

export const discussions: PlantPreview[] = [
  { id: "seasonal-soup", gardenId: "cafe-camille", title: "Seasonal soup and sandwich combo" },
  { id: "sunday-brunch", gardenId: "bloom-kitchen", title: "Sunday brunch" },
];
