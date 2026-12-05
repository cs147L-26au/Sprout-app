import type { Reply, Database, Idea, Reaction } from "../types/model.ts";
import catalog from "../../server/data/curated-restaurants.json" with { type: "json" };
import categoryLabels from "./restaurantCategories.json" with { type: "json" };

// All mock community content and fixture construction live here.
export const homeGardens = catalog.restaurants.map(restaurant => ({
  id: restaurant.id, name: restaurant.name,
  categories: restaurant.categories.map(category => categoryLabels[category as keyof typeof categoryLabels]).join(" · "),
  price: restaurant.priceTier === null ? "" : "$".repeat(restaurant.priceTier),
}));
const coffee = catalog.restaurants.find(r => r.categories.includes("coffee")) ?? catalog.restaurants[0];
const tea = catalog.restaurants.find(r => r.categories.includes("boba")) ?? coffee;
const cookies = catalog.restaurants.find(r => r.id === "antoines-cookie-shop-palo-alto") ?? coffee;
// Figma's populated starting Home, using the existing restaurant catalog.
// Only the profile and memberships are initialized; votes/waters start unselected.
export const prototypeDefaults = {
  name: "Dominic Cheng",
  joinedIds: [...new Set([coffee.id, tea.id, ...homeGardens.slice(0, 4).map(g => g.id)])].slice(0, 4),
  feedIds: ["halloween-poll", "oat-milk", "topping-poll"],
};
const timestamp = new Date().toISOString();
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
const reply = (id: string, authorId: string, text: string, upvotes = 0): Reply => ({ id, authorId, text, upvotes, createdAt: new Date().toISOString() });

export function createDemoContent() {
  return {
    users: [
      { id: "dom", name: prototypeDefaults.name, initials: "DC" },
      { id: "kelly", name: "Kelly Su", initials: "KS" },
      { id: "anthony", name: "Anthony Shen", initials: "AS" },
      { id: "ryan", name: "Ryan Li", initials: "RL" },
      { id: "sophie", name: "Sophie Diaz", initials: "SD" },
    ],
    joinedIds: [...prototypeDefaults.joinedIds],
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
      { id: "brown-butter-cookie", restaurantId: cookies.id, kind: "discussion", title: "Brown butter sea salt cookie", waters: 7, replies: [
        reply("reply-bb-1", "sophie", "The salty-sweet ones are always the first to sell out", 3),
        reply("reply-bb-2", "anthony", "Keep the big chocolate chunks please", 1),
      ] },
      { id: "gluten-free-cookie", restaurantId: cookies.id, kind: "discussion", title: "A gluten-free cookie every day", waters: 4, replies: [
        reply("reply-gf-1", "ryan", "My roommate would come every week for this", 2),
      ] },
      { id: "friday-late-hours", restaurantId: cookies.id, kind: "discussion", title: "Stay open until 11 on Fridays", waters: 2, replies: [] },
      { id: "cookie-dough-scoops", restaurantId: cookies.id, kind: "discussion", title: "Edible cookie dough by the scoop", waters: 1, replies: [] },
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
      { id: "seed-9", restaurantId: cookies.id, text: "Ice cream cookie sandwiches", createdAt: daysAgo(2), authorId: "anthony", upvotes: 7 },
      { id: "seed-10", restaurantId: cookies.id, text: "Mini cookie boxes for gifting", createdAt: daysAgo(1), authorId: "kelly", upvotes: 5 },
    ],
    blooms: [
      { id: "bloom-1", restaurantId: coffee.id, title: "Seasonal veggie bowl", bloomedAt: timestamp, flowerStyle: "sunflower" },
      { id: "bloom-2", restaurantId: coffee.id, title: "Lavender honey latte", bloomedAt: daysAgo(5), flowerStyle: "lavender" },
      { id: "bloom-3", restaurantId: coffee.id, title: "Weekend jazz sessions", bloomedAt: daysAgo(3), flowerStyle: "iris" },
      { id: "bloom-4", restaurantId: tea.id, title: "Reusable cup discount", bloomedAt: daysAgo(7), flowerStyle: "cornflower" },
      { id: "bloom-5", restaurantId: cookies.id, title: "Warm batch out of the oven at 3pm", bloomedAt: daysAgo(6), flowerStyle: "dahlia-orange" },
      { id: "bloom-6", restaurantId: cookies.id, title: "Cookie and milk pairing flight", bloomedAt: daysAgo(10), flowerStyle: "tulip" },
      { id: "bloom-7", restaurantId: cookies.id, title: "Pumpkin snickerdoodles for fall", bloomedAt: daysAgo(14), flowerStyle: "poppy-pink" },
    ],
    activity: [
      { id: "activity-1", text: `${tea.name} planted Oat milk for every tea.`, createdAt: timestamp, plantId: "oat-milk", read: false },
      { id: "activity-2", text: `${coffee.name} started a Halloween menu poll.`, createdAt: timestamp, plantId: "halloween-poll", read: false },
    ],
  };
}



/** Convert demo copy into records; counts come from generated fictional supporters. */
export function createMockDatabase(): Database {
  const demo = createDemoContent();
  const now = new Date().toISOString();
  const db: Database = { profiles: [...demo.users], gardens: homeGardens.map(g => ({ ...g })),
    memberships: demo.joinedIds.map(gardenId => ({ userId: "dom", gardenId, joinedAt: now, lastVisitedAt: null })),
    ideas: [], polls: [], pollVotes: [], replies: [], reactions: [] };
  function supporter(index: number) {
    const id = `supporter-${index}`;
    if (!db.profiles.some(p => p.id === id)) db.profiles.push({ id, name: `Community Member ${index + 1}`, initials: "CM" });
    return id;
  }
  function reactions(count: number, target: Omit<Reaction, "userId" | "createdAt">) {
    for (let i = 0; i < count; i++) db.reactions.push({ ...target, userId: supporter(i), createdAt: now } as Reaction);
  }
  for (const p of demo.plants) {
    if (p.kind === "poll") {
      db.polls.push({ id: p.id, gardenId: p.restaurantId, question: p.title, options: p.options!.map(({ id, label }) => ({ id, label })), createdAt: now, closesAt: null });
      let index = 0;
      for (const option of p.options!) for (let i = 0; i < option.votes; i++) db.pollVotes.push({ userId: supporter(index++), pollId: p.id, optionId: option.id, updatedAt: now });
    } else {
      const source = demo.seeds.find(s => s.restaurantId === p.restaurantId && s.text === p.title);
      db.ideas.push({ id: p.id, gardenId: p.restaurantId, authorId: source?.authorId ?? "kelly", text: p.title, createdAt: source?.createdAt ?? now, status: "selected", selectedAt: now, implementedAt: null, flowerStyle: "daisy" });
      reactions(p.waters!, { kind: "water", ideaId: p.id, replyId: null });
    }
    for (const r of p.replies) {
      db.replies.push({ id: r.id, authorId: r.authorId, text: r.text, createdAt: r.createdAt, ...(p.kind === "poll" ? { pollId: p.id, ideaId: null } : { ideaId: p.id, pollId: null }) });
      reactions(r.upvotes, { kind: "reply_upvote", ideaId: null, replyId: r.id });
    }
  }
  for (const b of demo.blooms) {
    const source = demo.seeds.find(s => s.restaurantId === b.restaurantId && s.text === b.title);
    db.ideas.push({ id: source?.id ?? b.id, gardenId: b.restaurantId, authorId: source?.authorId ?? "dom", text: b.title, createdAt: source && source.createdAt < b.bloomedAt ? source.createdAt : b.bloomedAt, status: "implemented", selectedAt: b.bloomedAt, implementedAt: b.bloomedAt, flowerStyle: b.flowerStyle });
  }
  for (const s of demo.seeds) {
    let idea = db.ideas.find(i => i.gardenId === s.restaurantId && i.text === s.text);
    if (!idea) {
      idea = { id: s.id, gardenId: s.restaurantId, authorId: s.authorId, text: s.text, createdAt: s.createdAt, status: "seed", selectedAt: null, implementedAt: null, flowerStyle: "daisy" } satisfies Idea;
      db.ideas.push(idea);
    }
    reactions(s.upvotes, { kind: "seed_upvote", ideaId: idea.id, replyId: null });
  }
  return db;
}
