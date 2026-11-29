import type { Gem, Reply } from "@/data/types";

/** The signed-in demo user for this checkpoint. */
export const CURRENT_USER_ID = "user-me";

/** Profile shown as the author of gems the current user posts. */
export const CURRENT_USER = {
  id: CURRENT_USER_ID,
  name: "cubbot",
  avatarUrl: "https://i.pravatar.cc/150?img=68",
} as const;

/** Ownership is decided from the current user id vs. the gem's author id, not a stored flag. */
export function isOwnGem(gem: Gem): boolean {
  return gem.ownerId === CURRENT_USER_ID;
}

/** Older sample replies only store a display name; new replies carry an author id. */
export function isOwnReply(reply: Reply): boolean {
  return reply.authorId === CURRENT_USER_ID ||
    (reply.authorId === undefined && reply.authorName === CURRENT_USER.name);
}
