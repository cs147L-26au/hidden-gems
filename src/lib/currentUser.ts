import type { Gem } from "@/data/types";

/** The signed-in demo user for this checkpoint. */
export const CURRENT_USER_ID = "user-me";

/** Ownership is decided from the current user id vs. the gem's author id, not a stored flag. */
export function isOwnGem(gem: Gem): boolean {
  return gem.ownerId === CURRENT_USER_ID;
}
