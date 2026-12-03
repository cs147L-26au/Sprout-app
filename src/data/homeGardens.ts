import { useSyncExternalStore } from "react";
import type { HomeState } from "../types/model.ts";
import { SavedMutationError, type GardenCommand, type GardenService } from "../services/gardenService.ts";
export type { Person, Reply, Option, Plant, Activity, Seed, HomeState } from "../types/model.ts";


export type StoreSnapshot = { data: HomeState | null; loading: boolean; pending: boolean; error: string | null };
/** Serial writes prevent an older response from overwriting newer state. */
export function createHomeStore(initialService: GardenService) {
  let service = initialService;
  let state: StoreSnapshot = { data: null, loading: false, pending: false, error: null };
  const listeners = new Set<() => void>();
  let queue: Promise<unknown> = Promise.resolve();
  let loadRequest: Promise<boolean> | null = null;
  let pendingCount = 0;
  let generation = 0;
  const publish = (patch: Partial<StoreSnapshot>) => { state = { ...state, ...patch }; listeners.forEach(fn => fn()); };
  const message = (error: unknown) => error instanceof Error ? error.message : "Something went wrong. Please try again.";
  function load(): Promise<boolean> {
    if (loadRequest) return loadRequest;
    const epoch = generation;
    const adapter = service;
    publish({ loading: true, error: null });
    const task = queue.then(async () => {
      if (epoch !== generation) return false;
      try {
        const data = await adapter.load();
        if (epoch !== generation) return false;
        publish({ data, error: null }); return true;
      } catch (error) {
        if (epoch === generation) publish({ error: message(error) });
        return false;
      } finally {
        if (epoch === generation) { publish({ loading: false }); loadRequest = null; }
      }
    });
    queue = task; loadRequest = task; return task;
  }
  function execute(command: GardenCommand): Promise<boolean> {
    const epoch = generation;
    const adapter = service;
    pendingCount++;
    publish({ pending: true, error: null });
    const task = queue.then(async () => {
      if (epoch !== generation) return false;
      try {
        const data = await adapter.execute(command, state.data ?? undefined);
        if (epoch !== generation) return false;
        publish({ data }); return true;
      } catch (error) {
        if (epoch !== generation) return false;
        publish({ error: message(error) });
        return error instanceof SavedMutationError;
      } finally {
        if (epoch === generation) publish({ pending: --pendingCount > 0 });
      }
    });
    queue = task; return task;
  }
  function setService(next: GardenService) {
    generation++;
    service = next; queue = Promise.resolve(); loadRequest = null; pendingCount = 0;
    publish({ data: null, loading: false, pending: false, error: null });
  }
  return { load, execute, setService, getSnapshot: () => state,
    dismissError: () => publish({ error: null }),
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
  };
}

// The root layout supplies an account-bound Supabase service after sign-in.
const signedOutService: GardenService = {
  async load() { throw new Error("Please sign in."); },
  async execute() { throw new Error("Please sign in."); },
};
export const homeStore = createHomeStore(signedOutService);
export const clearHomeSession = () => homeStore.setService(signedOutService);
export const useHomeRequest = () => useSyncExternalStore(homeStore.subscribe, homeStore.getSnapshot, homeStore.getSnapshot);
export function useHomeData() {
  const state = useHomeRequest();
  if (!state.data) throw new Error("Home data must load before rendering screens.");
  return state.data;
}
const data = () => homeStore.getSnapshot().data;
export const homeActions = {
  vote: (pollId: string, optionId: string) => homeStore.execute({ type: "vote", pollId, optionId }),
  water: (ideaId: string) => homeStore.execute({ type: "water", ideaId, active: !data()?.watered.includes(ideaId) }),
  reply: (targetId: string, text: string) => homeStore.execute({ type: "reply", targetId, text }),
  toggleMembership: (gardenId: string) => homeStore.execute({ type: "membership", gardenId, joined: !data()?.joinedIds.includes(gardenId) }),
  visit: (gardenId: string) => homeStore.execute({ type: "visit", gardenId }),
  markRead: (activityId?: string) => homeStore.execute({ type: "read", activityId }),
  addSeed: (gardenId: string, text: string) => homeStore.execute({ type: "addSeed", gardenId, text }),
  upvoteSeed: (ideaId: string) => homeStore.execute({ type: "seed_upvote", ideaId, active: !data()?.votedSeeds.includes(ideaId) }),
  upvoteReply: (_plantId: string, replyId: string) => homeStore.execute({ type: "reply_upvote", replyId, active: !data()?.votedReplies.includes(replyId) }),
};

export const joinedGardens = (data: HomeState) => data.joinedIds.flatMap(id => data.gardens.filter(g => g.id === id));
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

export const submittedIdeas = (data: HomeState) => data.ideas.filter(idea => idea.authorId === data.currentUserId);
export const wateredIdeas = (data: HomeState) => data.ideas.filter(idea => data.watered.includes(idea.id));
