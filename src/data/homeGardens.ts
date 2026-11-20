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
export type Seed = { id: string; restaurantId: string; createdAt: string; text: string; authorId: string; upvotes: number };
export type HomeState = {
  currentUserId: string; users: Person[]; joinedIds: string[];
  lastViewed: Record<string, string>; votes: Record<string, string>; watered: string[];
  plants: Plant[]; feedIds: string[]; activity: Activity[];
  seeds: Seed[];
  votedSeeds: string[];
  votedReplies: string[];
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
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
const reply = (id: string, authorId: string, text: string, upvotes = 0): Reply => ({ id, authorId, text, upvotes, createdAt: new Date().toISOString() });

export function createInitialHomeState(): HomeState {
  return {
    currentUserId: "dom",
    users: [
      { id: "dom", name: "Dominic Cheng", initials: "DC" },
      { id: "kelly", name: "Kelly Su", initials: "KS" },
      { id: "anthony", name: "Anthony Shen", initials: "AS" },
      { id: "ryan", name: "Ryan Li", initials: "RL" },
      { id: "sophie", name: "Sophie Diaz", initials: "SD" },
    ],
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
      { id: "less-sweet", restaurantId: tea.id, kind: "discussion", title: "Less sweet options for every drink", waters: 8, replies: [
        reply("reply-ls-1", "kelly", "Yes! I always have to ask for 25% sugar", 4),
      ] },
      { id: "study-tables", restaurantId: tea.id, kind: "discussion", title: "Study tables by the window", waters: 6, replies: [] },
      { id: "taro-slush", restaurantId: tea.id, kind: "discussion", title: "Taro slush for summer", waters: 7, replies: [] },
      { id: "cold-brew", restaurantId: tea.id, kind: "discussion", title: "Cold brew oolong", waters: 2, replies: [] },
      { id: "quiet-mornings", restaurantId: coffee.id, kind: "discussion", title: "Quieter music in the mornings", waters: 5, replies: [] },
      { id: "cranberry-scones", restaurantId: coffee.id, kind: "discussion", title: "Cranberry orange scones on weekends", waters: 9, replies: [
        reply("reply-cs-1", "ryan", "Sunday mornings would be perfect for this", 2),
      ] },
    ],
    seeds: [
      { id: "seed-1", restaurantId: coffee.id, text: "Peppermint mocha with oat milk", createdAt: daysAgo(4), authorId: "dom", upvotes: 12 },
      { id: "seed-2", restaurantId: coffee.id, text: "Oat milk cold foam", createdAt: daysAgo(5), authorId: "dom", upvotes: 4 },
      { id: "seed-3", restaurantId: coffee.id, text: "Cranberry orange scones on weekends", createdAt: daysAgo(2), authorId: "ryan", upvotes: 9 },
      { id: "seed-4", restaurantId: coffee.id, text: "Quieter music in the mornings", createdAt: daysAgo(4), authorId: "kelly", upvotes: 5 },
      { id: "seed-5", restaurantId: coffee.id, text: "Lavender honey latte", createdAt: daysAgo(3), authorId: "sophie", upvotes: 3 },
      { id: "seed-6", restaurantId: tea.id, text: "Less sweet options for every drink", createdAt: daysAgo(3), authorId: "kelly", upvotes: 8 },
      { id: "seed-7", restaurantId: tea.id, text: "Study tables by the window", createdAt: daysAgo(1), authorId: "anthony", upvotes: 6 },
      { id: "seed-8", restaurantId: tea.id, text: "Reusable cup discount", createdAt: daysAgo(5), authorId: "ryan", upvotes: 4 },
    ],
    votedSeeds: [],
    votedReplies: [],
    blooms: [
      { id: "bloom-1", restaurantId: coffee.id, title: "Seasonal veggie bowl", bloomedAt: timestamp },
      { id: "bloom-2", restaurantId: coffee.id, title: "Lavender honey latte", bloomedAt: daysAgo(5) },
      { id: "bloom-3", restaurantId: coffee.id, title: "Weekend jazz sessions", bloomedAt: daysAgo(3) },
      { id: "bloom-4", restaurantId: tea.id, title: "Reusable cup discount", bloomedAt: daysAgo(7) },
    ],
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
  | { type: "read"; activityId?: string }
  | { type: "addSeed"; id: string; restaurantId: string; text: string }
  | { type: "upvoteSeed"; seedId: string }
  | { type: "upvoteReply"; plantId: string; replyId: string };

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
  if (action.type === "addSeed") {
    if (!action.text.trim()) return state;
    const newSeed: Seed = { id: action.id, restaurantId: action.restaurantId, text: action.text.trim(), createdAt: new Date().toISOString(), authorId: state.currentUserId, upvotes: 1 };
    return { ...state, seeds: [newSeed, ...state.seeds], votedSeeds: [...state.votedSeeds, action.id] };
  }
  if (action.type === "upvoteSeed") {
    const seed = state.seeds.find(s => s.id === action.seedId);
    if (!seed) return state;
    const voted = state.votedSeeds.includes(action.seedId);
    return {
      ...state,
      votedSeeds: voted ? state.votedSeeds.filter(id => id !== action.seedId) : [...state.votedSeeds, action.seedId],
      seeds: state.seeds.map(s => s.id === action.seedId ? { ...s, upvotes: s.upvotes + (voted ? -1 : 1) } : s),
    };
  }
  if (action.type === "upvoteReply") {
    const plant = state.plants.find(p => p.id === action.plantId);
    if (!plant) return state;
    const voted = state.votedReplies.includes(action.replyId);
    return {
      ...state,
      votedReplies: voted ? state.votedReplies.filter(id => id !== action.replyId) : [...state.votedReplies, action.replyId],
      plants: state.plants.map(p => p.id !== action.plantId ? p : {
        ...p,
        replies: p.replies.map(r => r.id !== action.replyId ? r : { ...r, upvotes: r.upvotes + (voted ? -1 : 1) }),
      }),
    };
  }
  return { ...state, activity: state.activity.map(item => !action.activityId || item.id === action.activityId ? { ...item, read: true } : item) };
}

let state = createInitialHomeState();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const snapshot = () => state;
function dispatch(action: HomeAction) { state = reduceHome(state, action); listeners.forEach(listener => listener()); }
let nextReplyId = 0;
let nextSeedId = 0;
export const homeActions = {
  vote: (plantId: string, optionId: string) => dispatch({ type: "vote", plantId, optionId }),
  water: (plantId: string) => dispatch({ type: "water", plantId }),
  reply: (plantId: string, text: string) => dispatch({ type: "reply", plantId, reply: reply(`local-${Date.now()}-${++nextReplyId}`, state.currentUserId, text) }),
  toggleMembership: (restaurantId: string) => dispatch({ type: "membership", restaurantId }),
  visit: (restaurantId: string) => dispatch({ type: "visit", restaurantId, at: new Date().toISOString() }),
  markRead: (activityId?: string) => dispatch({ type: "read", activityId }),
  addSeed: (restaurantId: string, text: string) => dispatch({ type: "addSeed", id: `seed-local-${Date.now()}-${++nextSeedId}`, restaurantId, text }),
  upvoteSeed: (seedId: string) => dispatch({ type: "upvoteSeed", seedId }),
  upvoteReply: (plantId: string, replyId: string) => dispatch({ type: "upvoteReply", plantId, replyId }),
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
