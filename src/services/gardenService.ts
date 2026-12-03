import type { Database, Reaction, Activity, HomeState, Plant } from "../types/model.ts";
import { createMockDatabase, createDemoContent, prototypeDefaults } from "../data/mockData.ts";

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
  execute(command: GardenCommand, current?: HomeState): Promise<HomeState>;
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
      ownerStory: i.ownerStory, photoUrl: i.photoUrl,
      waters: db.reactions.filter(r => r.kind === "water" && r.ideaId === i.id).length })),
  ];
  const feedIds = plants.filter(p => p.kind === "poll" || p.status === "selected").map(p => p.id);
  const feedRank = (id: string) => {
    const index = prototypeDefaults.feedIds.indexOf(id);
    return index < 0 ? prototypeDefaults.feedIds.length : index;
  };
  feedIds.sort((a, b) => feedRank(a) - feedRank(b));
  return {
    ideas: db.ideas, currentUserId: userId, gardens: db.gardens, users: db.profiles,
    joinedIds: memberships.map(m => m.gardenId),
    lastViewed: Object.fromEntries(memberships.map(m => [m.gardenId, m.lastVisitedAt ?? ""])),
    votes: Object.fromEntries(db.pollVotes.filter(v => v.userId === userId).map(v => [v.pollId, v.optionId])),
    watered: mine.filter(r => r.kind === "water").map(r => r.ideaId!),
    votedSeeds: mine.filter(r => r.kind === "seed_upvote").map(r => r.ideaId!),
    votedReplies: mine.filter(r => r.kind === "reply_upvote").map(r => r.replyId!),
    plants, feedIds,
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

/** A write succeeded, but the following refresh failed. Do not resubmit drafts. */
export class SavedMutationError extends Error {}

/** Real database adapter; callers bind it to one authenticated account. */
export function createSupabaseGardenService(client: import('@supabase/supabase-js').SupabaseClient, userId: string): GardenService {
  const submissionIds = new Map<string, string>();
  const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };
  async function insertOnce(table: string, record: Record<string, unknown>) {
    const { error } = await client.from(table).insert(record);
    if (error?.code !== '23505') check(error);
  }
  async function ensureProfile() {
    const { data: auth, error: authError } = await client.auth.getUser();
    check(authError);
    if (auth.user?.id !== userId) throw new Error('Please sign in again.');
    const { data, error } = await client.from('profiles').select('id').eq('id', userId).maybeSingle();
    check(error);
    if (!data) {
      const name = String(auth.user.user_metadata?.name || prototypeDefaults.name).trim().slice(0, 100) || prototypeDefaults.name;
      const initials = name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
      await insertOnce('profiles', { id: userId, name, initials });
    }
    if (!auth.user.user_metadata?.sprout_starter_initialized) {
      // Finish setup before exposing Home. Retrying a partial setup is harmless.
      // The marker lives in Supabase so leaving all gardens later stays intentional.
      for (const gardenId of prototypeDefaults.joinedIds) {
        await insertOnce('memberships', { user_id: userId, garden_id: gardenId });
      }
      check((await client.auth.updateUser({ data: { sprout_starter_initialized: true } })).error);
    }
  }
  // Fetch complete pages rather than silently relying on the API's row limit.
  async function rows(table: string, order: string, ownerColumn?: string) {
    const all = [];
    for (let offset = 0; ; offset += 500) {
      let query = client.from(table).select('*').order(order).range(offset, offset + 499);
      if (ownerColumn) query = query.eq(ownerColumn, userId);
      const { data, error } = await query;
      check(error);
      all.push(...(data ?? []));
      if (!data || data.length < 500) return all;
    }
  }
  async function load(): Promise<HomeState> {
    await ensureProfile();
    const [profiles, gardens, memberships, ideas, polls, votes, replies, reactions] = await Promise.all([
      rows('profiles', 'id'), rows('gardens', 'id'), rows('memberships', 'garden_id', 'user_id'),
      rows('ideas', 'id'), rows('polls', 'id'), rows('poll_votes', 'poll_id', 'user_id'),
      rows('replies', 'id'), rows('reactions', 'id', 'user_id'),
    ]);
    const db: Database = {
      profiles: profiles.map(r => ({ id: r.id, name: r.name, initials: r.initials, avatarUrl: r.avatar_url ?? undefined })),
      gardens: gardens.map(r => ({ id: r.id, name: r.name, categories: r.categories, price: r.price, description: r.description, photoUrl: r.photo_url })),
      memberships: memberships.map(r => ({ userId: r.user_id, gardenId: r.garden_id, joinedAt: r.joined_at, lastVisitedAt: r.last_visited_at })),
      ideas: ideas.map(r => ({ id: r.id, gardenId: r.garden_id, authorId: r.author_id, text: r.text, status: r.status,
        createdAt: r.created_at, selectedAt: r.selected_at, implementedAt: r.implemented_at, flowerStyle: r.flower_style,
        ownerStory: r.owner_story ?? undefined, photoUrl: r.photo_url ?? undefined })),
      polls: polls.map(r => ({ id: r.id, gardenId: r.garden_id, question: r.question, options: r.options, createdAt: r.created_at, closesAt: r.closes_at })),
      pollVotes: votes.map(r => ({ userId: r.user_id, pollId: r.poll_id, optionId: r.option_id, updatedAt: r.updated_at })),
      replies: replies.map(r => ({ id: r.id, authorId: r.author_id, text: r.text, createdAt: r.created_at, ideaId: r.idea_id, pollId: r.poll_id })),
      reactions: reactions.map(r => ({ userId: r.user_id, kind: r.kind, ideaId: r.idea_id, replyId: r.reply_id, createdAt: r.created_at })),
    };
    const result = projectHome(db, userId);
    // RLS only exposes my interaction rows. Counts must come from the aggregate RPC.
    const totals = new Map<string, number>();
    for (const garden of gardens) {
      const { data, error } = await client.rpc('garden_engagement', { p_garden_id: garden.id });
      check(error);
      for (const row of data ?? []) totals.set(JSON.stringify([row.target_type, row.target_id, row.kind, row.option_id]), Number(row.total));
    }
    const count = (type: string, id: string, kind: string, option: string | null = null) => totals.get(JSON.stringify([type, id, kind, option])) ?? 0;
    for (const plant of result.plants) {
      if (plant.kind === 'discussion') plant.waters = count('idea', plant.id, 'water');
      else for (const option of plant.options) option.votes = count('poll', plant.id, 'vote', option.id);
      for (const reply of plant.replies) reply.upvotes = count('reply', reply.id, 'reply_upvote');
    }
    for (const seed of result.seeds) seed.upvotes = count('idea', seed.id, 'seed_upvote');
    return result;
  }
  async function refreshWater(current: HomeState, ideaId: string, gardenId: string): Promise<HomeState> {
    const [reaction, total] = await Promise.all([
      client.from('reactions').select('idea_id').eq('user_id', userId)
        .eq('kind', 'water').eq('idea_id', ideaId).maybeSingle(),
      client.rpc('garden_engagement', { p_garden_id: gardenId })
        .eq('target_type', 'idea').eq('target_id', ideaId).eq('kind', 'water'),
    ]);
    check(reaction.error);
    check(total.error);
    const watered = current.watered.filter(id => id !== ideaId);
    if (reaction.data) watered.push(ideaId);
    return {
      ...current,
      watered,
      plants: current.plants.map(plant => plant.id === ideaId && plant.kind === 'discussion'
        ? { ...plant, waters: Number(total.data?.[0]?.total ?? 0) } : plant),
    };
  }
  return {
    load,
    async execute(command, current) {
      switch (command.type) {
        case 'membership':
          if (command.joined) await insertOnce('memberships', { user_id: userId, garden_id: command.gardenId });
          else check((await client.from('memberships').delete().eq('user_id', userId).eq('garden_id', command.gardenId)).error);
          break;
        case 'visit':
          check((await client.from('memberships').update({ last_visited_at: new Date().toISOString() }).eq('user_id', userId).eq('garden_id', command.gardenId)).error);
          break;
        case 'water': case 'seed_upvote': case 'reply_upvote': {
          const target = command.type === 'reply_upvote' ? { reply_id: command.replyId } : { idea_id: command.ideaId };
          if (command.active) await insertOnce('reactions', { user_id: userId, kind: command.type, ...target });
          else check((await client.from('reactions').delete().match({ user_id: userId, kind: command.type, ...target })).error);
          break;
        }
        case 'vote': {
          // Column grants allow only option_id updates, so don't upsert a full row.
          const { error } = await client.from('poll_votes').insert({ user_id: userId, poll_id: command.pollId, option_id: command.optionId });
          if (error?.code === '23505') check((await client.from('poll_votes').update({ option_id: command.optionId }).eq('user_id', userId).eq('poll_id', command.pollId)).error);
          else check(error);
          break;
        }
        case 'addSeed': case 'reply': {
          const text = command.text.trim();
          if (!text || text.length > (command.type === 'addSeed' ? 280 : 2000)) throw new Error('Enter a valid message.');
          const key = JSON.stringify(command);
          const id = submissionIds.get(key) ?? `client-${Date.now()}-${Math.random().toString(36).slice(2)}`;
          submissionIds.set(key, id); // Retain on ambiguous failure; retry uses the same ID.
          if (command.type === 'addSeed') await insertOnce('ideas', { id, author_id: userId, garden_id: command.gardenId, text });
          else {
            const { data, error } = await client.from('ideas').select('id').eq('id', command.targetId).maybeSingle();
            check(error);
            await insertOnce('replies', { id, author_id: userId, text, ...(data ? { idea_id: command.targetId } : { poll_id: command.targetId }) });
          }
          submissionIds.delete(key);
          break;
        }
        case 'read': break; // Live notifications are not implemented; no fake activity is loaded.
      }
      try {
        // A water toggle changes only this plant's count and my reaction.
        if (command.type === 'water' && current?.currentUserId === userId) {
          const plant = current.plants.find(p => p.id === command.ideaId && p.kind === 'discussion');
          if (plant) return await refreshWater(current, plant.id, plant.restaurantId);
        }
        return await load();
      }
      catch { throw new SavedMutationError('Your change was saved, but the latest data could not load. Refresh to see it.'); }
    },
  };
}
