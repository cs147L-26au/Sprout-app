/** Persistence records. IDs are opaque strings; timestamps are ISO-8601 UTC. */
export type Profile = { id: string; name: string; initials: string; avatarUrl?: string };
export type Garden = { id: string; name: string; categories: string; price: string; description?: string; photoUrl?: string };
export type Membership = { userId: string; gardenId: string; joinedAt: string; lastVisitedAt: string | null };
export type Idea = {
  id: string; gardenId: string; authorId: string; text: string; createdAt: string;
  flowerStyle: string;
  ownerStory?: string;
  photoUrl?: string;
} & (
  | { status: "seed"; selectedAt: null; implementedAt: null }
  | { status: "selected"; selectedAt: string; implementedAt: null }
  | { status: "implemented"; selectedAt: string; implementedAt: string }
);
export type Poll = { id: string; gardenId: string; question: string; options: { id: string; label: string }[]; createdAt: string; closesAt: string | null };
export type PollVote = { userId: string; pollId: string; optionId: string; updatedAt: string };
export type ReplyRecord = { id: string; authorId: string; text: string; createdAt: string } & (
  | { ideaId: string; pollId: null } | { ideaId: null; pollId: string }
);
export type Reaction = { userId: string; createdAt: string } & (
  | { kind: "water" | "seed_upvote"; ideaId: string; replyId: null }
  | { kind: "reply_upvote"; ideaId: null; replyId: string }
);
export type Database = {
  profiles: Profile[]; gardens: Garden[]; memberships: Membership[]; ideas: Idea[];
  polls: Poll[]; pollVotes: PollVote[]; replies: ReplyRecord[]; reactions: Reaction[];
};
export const GROWTH_THRESHOLDS = { growing: 3, budding: 6 } as const;
export function ideaStage(status: Idea["status"], waters: number) {
  if (status === "implemented") return "flower";
  if (status === "seed") return "seed";
  return waters >= GROWTH_THRESHOLDS.budding ? "budding" : waters >= GROWTH_THRESHOLDS.growing ? "growing" : "sprout";
}

// Derived shapes consumed by the screens; these are not extra database tables.
export type Person = { id: string; name: string; initials: string };
export type Reply = { id: string; authorId: string; text: string; createdAt: string; upvotes: number };
export type Option = { id: string; label: string; votes: number };
export type Plant = {
  id: string; restaurantId: string; title: string; replies: Reply[];
  ownerStory?: string; photoUrl?: string;
} & ({ kind: "poll"; options: Option[] } | { kind: "discussion"; waters: number; status: "selected" | "implemented"; flowerStyle: string });
export type Activity = { id: string; text: string; createdAt: string; plantId: string; read: boolean };
export type Seed = { id: string; restaurantId: string; createdAt: string; text: string; authorId: string; upvotes: number };
export type HomeState = {
  ideas: Idea[]; gardens: Garden[]; currentUserId: string; users: Person[]; joinedIds: string[];
  lastViewed: Record<string, string>; votes: Record<string, string>; watered: string[];
  plants: Plant[]; feedIds: string[]; activity: Activity[];
  seeds: Seed[];
  votedSeeds: string[];
  votedReplies: string[];
  blooms: { id: string; restaurantId: string; title: string; bloomedAt: string }[];
};

