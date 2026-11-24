import type { Database, Reaction, Activity, HomeState, Plant } from "../types/model.ts";
import { createMockDatabase, createDemoContent } from "../data/mockData.ts";

/** Commands contain intent, never an author/user ID. The adapter obtains the session user. */
export type GardenCommand =
  | { type: "membership"; gardenId: string; joined: boolean }
  | { type: "visit"; gardenId: string }
  | { type: "addSeed"; gardenId: string; text: string }
  | { type: "water" | "seed_upvote"; ideaId: string; active: boolean }
  | { type: "reply_upvote"; replyId: string; active: boolean }
  | { type: "vote"; pollId: string; optionId: string }
  | { type: "reply"; targetId: string; text: string }
  | { type: "read"; activityId?: string };
/** UI-facing async boundary. A Supabase adapter can query/project records behind it. */
export interface GardenService {
  load(): Promise<HomeState>;
  execute(command: GardenCommand): Promise<HomeState>;
}


/** Screen models are derived, not additional persistence tables. */
export function projectHome(db: Database, userId: string, activity: Activity[] = []): HomeState {
  const mine = db.reactions.filter(r => r.userId === userId);
  const memberships = db.memberships.filter(m => m.userId === userId);
  const replies = (id: string) => db.replies.filter(r => r.ideaId === id || r.pollId === id).map(r => ({
    id: r.id, authorId: r.authorId, text: r.text, createdAt: r.createdAt,
    upvotes: db.reactions.filter(v => v.kind === "reply_upvote" && v.replyId === r.id).length,
  }));
  const plants: Plant[] = [
    ...db.polls.map(p => ({ id: p.id, restaurantId: p.gardenId, title: p.question, kind: "poll" as const, replies: replies(p.id),
      options: p.options.map(o => ({ ...o, votes: db.pollVotes.filter(v => v.pollId === p.id && v.optionId === o.id).length })) })),
    ...db.ideas.filter(i => i.status !== "seed").map(i => ({ id: i.id, restaurantId: i.gardenId, title: i.text, kind: "discussion" as const,
      status: i.status as "selected" | "implemented", flowerStyle: i.flowerStyle, replies: replies(i.id),
      waters: db.reactions.filter(r => r.kind === "water" && r.ideaId === i.id).length })),
  ];
  return {
    ideas: db.ideas, currentUserId: userId, gardens: db.gardens, users: db.profiles,
    joinedIds: memberships.map(m => m.gardenId),
    lastViewed: Object.fromEntries(memberships.map(m => [m.gardenId, m.lastVisitedAt ?? ""])),
    votes: Object.fromEntries(db.pollVotes.filter(v => v.userId === userId).map(v => [v.pollId, v.optionId])),
    watered: mine.filter(r => r.kind === "water").map(r => r.ideaId!),
    votedSeeds: mine.filter(r => r.kind === "seed_upvote").map(r => r.ideaId!),
    votedReplies: mine.filter(r => r.kind === "reply_upvote").map(r => r.replyId!),
    plants, feedIds: plants.filter(p => p.kind === "poll" || p.status === "selected").map(p => p.id),
    seeds: db.ideas.filter(i => i.status === "seed").map(i => ({ id: i.id, restaurantId: i.gardenId, text: i.text, authorId: i.authorId, createdAt: i.createdAt,
      upvotes: db.reactions.filter(r => r.kind === "seed_upvote" && r.ideaId === i.id).length })),
    blooms: db.ideas.filter(i => i.status === "implemented").map(i => ({ id: i.id, restaurantId: i.gardenId, title: i.text, bloomedAt: i.implementedAt! })),
    activity,
  };
}


// Records contain only JSON values; this also works in React Native runtimes.
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

export function createMockGardenService(options: {
  database?: Database; userId?: string; latencyMs?: number;
  beforeRequest?: () => void | Promise<void>;
} = {}): GardenService {
  const db = clone(options.database ?? createMockDatabase());
  const userId = options.userId ?? "dom";
  // Activity is a temporary demo fixture, not a ninth persistence table yet.
  let activity: Activity[] = userId === "dom" ? createDemoContent().activity : [];
  let sequence = 0;
  async function request() {
    await new Promise(resolve => setTimeout(resolve, options.latencyMs ?? 120));
    await options.beforeRequest?.();
    if (!db.profiles.some(p => p.id === userId)) throw new Error("Please sign in again.");
  }
  const snapshot = () => clone(projectHome(db, userId, activity));
  const requireGarden = (id: string) => { if (!db.gardens.some(g => g.id === id)) throw new Error("Garden not found."); };
  function text(value: string, limit: number) {
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > limit) throw new Error(`Enter between 1 and ${limit} characters.`);
    return trimmed;
  }
  return {
    async load() { await request(); return snapshot(); },
    async execute(command: GardenCommand) {
      await request();
      const now = new Date().toISOString();
      const id = () => `mock-${Date.now()}-${++sequence}`;
      switch (command.type) {
        case "membership": {
          requireGarden(command.gardenId);
          const existing = db.memberships.find(m => m.userId === userId && m.gardenId === command.gardenId);
          if (command.joined && !existing) db.memberships.push({ userId, gardenId: command.gardenId, joinedAt: now, lastVisitedAt: null });
          if (!command.joined) db.memberships = db.memberships.filter(m => m !== existing);
          break;
        }
        case "visit": {
          requireGarden(command.gardenId);
          const membership = db.memberships.find(m => m.userId === userId && m.gardenId === command.gardenId);
          if (membership) membership.lastVisitedAt = now;
          break;
        }
        case "addSeed": {
          requireGarden(command.gardenId);
          const body = text(command.text, 280);
          const ideaId = id();
          db.ideas.unshift({ id: ideaId, gardenId: command.gardenId, authorId: userId, text: body, createdAt: now,
            status: "seed", selectedAt: null, implementedAt: null, flowerStyle: "daisy" });
          db.reactions.push({ kind: "seed_upvote", userId, ideaId, replyId: null, createdAt: now });
          break;
        }
        case "water":
        case "seed_upvote":
        case "reply_upvote": {
          let target: Reaction;
          if (command.type === "reply_upvote") {
            if (!db.replies.some(r => r.id === command.replyId)) throw new Error("Reply not found.");
            target = { kind: command.type, userId, ideaId: null, replyId: command.replyId, createdAt: now };
          } else {
            const idea = db.ideas.find(i => i.id === command.ideaId);
            if (!idea || idea.status !== (command.type === "water" ? "selected" : "seed")) throw new Error("This idea is no longer available for that interaction.");
            target = { kind: command.type, userId, ideaId: command.ideaId, replyId: null, createdAt: now };
          }
          const matches = (r: Reaction) => r.userId === userId && r.kind === target.kind && r.ideaId === target.ideaId && r.replyId === target.replyId;
          if (command.active && !db.reactions.some(matches)) db.reactions.push(target);
          if (!command.active) db.reactions = db.reactions.filter(r => !matches(r));
          break;
        }
        case "vote": {
          const poll = db.polls.find(p => p.id === command.pollId);
          if (!poll || !poll.options.some(o => o.id === command.optionId)) throw new Error("Poll option not found.");
          if (poll.closesAt && poll.closesAt <= now) throw new Error("This poll has closed.");
          const vote = db.pollVotes.find(v => v.userId === userId && v.pollId === poll.id);
          if (vote) { vote.optionId = command.optionId; vote.updatedAt = now; }
          else db.pollVotes.push({ userId, pollId: poll.id, optionId: command.optionId, updatedAt: now });
          break;
        }
        case "reply": {
          const body = text(command.text, 2000);
          const idea = db.ideas.find(i => i.id === command.targetId && i.status !== "seed");
          const poll = db.polls.find(p => p.id === command.targetId);
          if (!idea && !poll) throw new Error("Discussion not found.");
          db.replies.push({ id: id(), authorId: userId, text: body, createdAt: now,
            ...(idea ? { ideaId: idea.id, pollId: null } : { ideaId: null, pollId: poll!.id }) });
          break;
        }
        case "read": activity = activity.map(a => !command.activityId || a.id === command.activityId ? { ...a, read: true } : a); break;
      }
      return snapshot();
    },
  };
}
