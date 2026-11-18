import { useSyncExternalStore } from "react";
import catalog from "../../server/data/curated-restaurants.json" with { type: "json" };
import categoryLabels from "./restaurantCategories.json" with { type: "json" };

// All Home mock records, selectors, and mutations live here. Screens consume this
// interface; replace its implementation with Supabase queries/subscriptions later.
// State lasts for this app session. No network calls or device persistence yet.
export type Person = { id: string; name: string; initials: string };
export type Reply = { id: string; authorId: string; text: string; createdAt: string; upvotes: number };
export type Option = { id: string; label: string; votes: number };
export type Plant = {
  id: string; restaurantId: string; title: string; replies: Reply[];
} & ({ kind: "poll"; options: Option[] } | { kind: "discussion"; waters: number });
export type Activity = { id: string; text: string; createdAt: string; plantId: string; read: boolean };
export type HomeState = {
  currentUserId: string; users: Person[]; joinedIds: string[];
  lastViewed: Record<string, string>; votes: Record<string, string>; watered: string[];
  plants: Plant[]; feedIds: string[]; activity: Activity[];
  seeds: { id: string; restaurantId: string; createdAt: string; text: string }[];
  blooms: { id: string; restaurantId: string; title: string; bloomedAt: string }[];
};

export const homeGardens = catalog.restaurants.map(restaurant => ({
  id: restaurant.id, name: restaurant.name,
  categories: restaurant.categories.map(category => categoryLabels[category as keyof typeof categoryLabels]).join(" · "),
  price: restaurant.priceTier === null ? "" : "$".repeat(restaurant.priceTier),
}));
const coffee = catalog.restaurants.find(r => r.categories.includes("coffee")) ?? catalog.restaurants[0];
const tea = catalog.restaurants.find(r => r.categories.includes("boba")) ?? coffee;
const timestamp = new Date().toISOString();
const reply = (id: string, authorId: string, text: string, upvotes = 0): Reply => ({ id, authorId, text, upvotes, createdAt: new Date().toISOString() });

export function createInitialHomeState(): HomeState {
  return {
    currentUserId: "dom",
    users: [{ id: "dom", name: "Dominic Cheng", initials: "DC" }, { id: "kelly", name: "Kelly Su", initials: "KS" }, { id: "anthony", name: "Anthony Shen", initials: "AS" }],
    joinedIds: [...new Set([coffee.id, tea.id, ...homeGardens.slice(0, 4).map(g => g.id)])].slice(0, 4),
    lastViewed: {}, votes: {}, watered: [],
    feedIds: ["halloween-poll", "oat-milk", "topping-poll"],
    plants: [
      { id: "halloween-poll", restaurantId: coffee.id, kind: "poll", title: "What was your favorite item on our Halloween menu?", replies: [], options: [
        { id: "cookies", label: "Spooky sugar cookies", votes: 29 }, { id: "latte", label: "Pumpkin spice latte", votes: 21 }, { id: "cupcake", label: "Caramel apple cupcake", votes: 34 },
      ] },
      { id: "oat-milk", restaurantId: tea.id, kind: "discussion", title: "Oat milk for every tea", waters: 3, replies: [
        reply("reply-1", "kelly", "yes please, oat milk in the jasmine green would be so good", 3),
        reply("reply-2", "anthony", "Do it for the cheese foam too", 1),
      ] },
      { id: "topping-poll", restaurantId: tea.id, kind: "poll", title: "Which new topping should we try?", replies: [], options: [
        { id: "foam", label: "Cheese foam", votes: 12 }, { id: "taro", label: "Taro balls", votes: 9 }, { id: "jelly", label: "Lychee jelly", votes: 6 },
      ] },
    ],
    seeds: [
      { id: "seed-1", restaurantId: coffee.id, text: "Peppermint mocha with oat milk", createdAt: timestamp },
      { id: "seed-2", restaurantId: coffee.id, text: "Oat milk cold foam", createdAt: timestamp },
    ],
    blooms: [{ id: "bloom-1", restaurantId: coffee.id, title: "Seasonal veggie bowl", bloomedAt: timestamp }],
    activity: [
      { id: "activity-1", text: `${tea.name} planted Oat milk for every tea.`, createdAt: timestamp, plantId: "oat-milk", read: false },
      { id: "activity-2", text: `${coffee.name} started a Halloween menu poll.`, createdAt: timestamp, plantId: "halloween-poll", read: false },
    ],
  };
}

export type HomeAction =
  | { type: "vote"; plantId: string; optionId: string }
  | { type: "water"; plantId: string }
  | { type: "reply"; plantId: string; reply: Reply }
  | { type: "membership"; restaurantId: string }
  | { type: "visit"; restaurantId: string; at: string }
  | { type: "read"; activityId?: string };

export function reduceHome(state: HomeState, action: HomeAction): HomeState {
  if (action.type === "vote") {
    const plant = state.plants.find(p => p.id === action.plantId);
    const previous = state.votes[action.plantId];
    if (plant?.kind !== "poll" || previous === action.optionId || !plant.options.some(o => o.id === action.optionId)) return state;
    return { ...state, votes: { ...state.votes, [plant.id]: action.optionId }, plants: state.plants.map(p => p.id !== plant.id ? p : {
      ...plant, options: plant.options.map(o => ({ ...o, votes: o.votes + Number(o.id === action.optionId) - Number(o.id === previous) })),
    }) };
  }
  if (action.type === "water") {
    if (!state.plants.some(p => p.id === action.plantId && p.kind === "discussion")) return state;
    const exists = state.watered.includes(action.plantId);
    return { ...state, watered: exists ? state.watered.filter(id => id !== action.plantId) : [...state.watered, action.plantId],
      plants: state.plants.map(p => p.id === action.plantId && p.kind === "discussion" ? { ...p, waters: p.waters + (exists ? -1 : 1) } : p) };
  }
  if (action.type === "reply") {
    if (!action.reply.text.trim() || !state.plants.some(p => p.id === action.plantId)) return state;
    return { ...state, plants: state.plants.map(p => p.id === action.plantId ? { ...p, replies: [...p.replies, { ...action.reply, text: action.reply.text.trim(), authorId: state.currentUserId }] } : p) };
  }
  if (action.type === "membership") {
    if (!homeGardens.some(g => g.id === action.restaurantId)) return state;
    return { ...state, joinedIds: state.joinedIds.includes(action.restaurantId) ? state.joinedIds.filter(id => id !== action.restaurantId) : [...state.joinedIds, action.restaurantId] };
  }
  if (action.type === "visit") return { ...state, lastViewed: { ...state.lastViewed, [action.restaurantId]: action.at } };
  return { ...state, activity: state.activity.map(item => !action.activityId || item.id === action.activityId ? { ...item, read: true } : item) };
}

let state = createInitialHomeState();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const snapshot = () => state;
function dispatch(action: HomeAction) { state = reduceHome(state, action); listeners.forEach(listener => listener()); }
let nextReplyId = 0;
export const homeActions = {
  vote: (plantId: string, optionId: string) => dispatch({ type: "vote", plantId, optionId }),
  water: (plantId: string) => dispatch({ type: "water", plantId }),
  reply: (plantId: string, text: string) => dispatch({ type: "reply", plantId, reply: reply(`local-${Date.now()}-${++nextReplyId}`, state.currentUserId, text) }),
  toggleMembership: (restaurantId: string) => dispatch({ type: "membership", restaurantId }),
  visit: (restaurantId: string) => dispatch({ type: "visit", restaurantId, at: new Date().toISOString() }),
  markRead: (activityId?: string) => dispatch({ type: "read", activityId }),
};
export const useHomeData = () => useSyncExternalStore(subscribe, snapshot, snapshot);
export const joinedGardens = (data: HomeState) => data.joinedIds.flatMap(id => homeGardens.filter(g => g.id === id));
export const homeFeed = (data: HomeState) => data.feedIds.flatMap(id => data.plants.filter(p => p.id === id && data.joinedIds.includes(p.restaurantId)));
export const personName = (data: HomeState, id: string) => {
  const person = data.users.find(user => user.id === id);
  if (id === data.currentUserId) return "You";
  const [first, last] = (person?.name ?? "Unknown user").split(" ");
  return `${first} ${last?.[0] ?? ""}.`;
};
export function gardenSummary(data: HomeState, id: string) {
  const newSeeds = data.seeds.filter(s => s.restaurantId === id && s.createdAt > (data.lastViewed[id] ?? "")).length;
  const blooms = data.blooms.filter(b => b.restaurantId === id).length;
  return { update: newSeeds ? `${newSeeds} new seed${newSeeds === 1 ? "" : "s"}` : data.plants.some(p => p.restaurantId === id && p.kind === "poll") ? "Poll open" : "Quiet this week",
    blooms: blooms ? `${blooms} bloom${blooms === 1 ? "" : "s"}` : "No blooms yet" };
}
