import type { Coordinates, Gem } from "@/data/types";
import { isOwnReply } from "@/lib/currentUser";
import { distanceMeters, isWithinCollectRadius } from "@/lib/distance";
import { isGemCollected, isGemOwner } from "@/lib/gemAccess";

/** Something that happened: a reply on your gem, or a friend posting one. */
export interface Notification {
  id: string;
  type: "reply" | "new-gem";
  gemId: string;
  gemTitle: string;
  actorName: string;
  actorAvatarUrl: string;
  /** The reply's words. */
  text?: string;
  createdAt: string;
}

/**
 * Worked out from the gems themselves until there's a backend that sends
 * notifications. Newest first. Only titles are used, so a locked gem's place
 * name and description never show up here.
 */
export function buildNotifications(gems: Gem[], userId?: string, username?: string): Notification[] {
  const items = gems.flatMap((gem): Notification[] => {
    if (isGemOwner(gem)) {
      return gem.replies
        .filter((reply) => !isOwnReply(reply, userId, username))
        .map((reply) => ({
          id: `reply:${gem.id}:${reply.id}`,
          type: "reply",
          gemId: gem.id,
          gemTitle: gem.title,
          actorName: reply.authorName,
          actorAvatarUrl: reply.authorAvatarUrl,
          text: reply.text || (reply.photoUrl ? "Sent a photo" : undefined),
          createdAt: reply.createdAt,
        }));
    }
    return [
      {
        id: `new-gem:${gem.id}`,
        type: "new-gem",
        gemId: gem.id,
        gemTitle: gem.title,
        actorName: gem.ownerName,
        actorAvatarUrl: gem.ownerAvatarUrl,
        createdAt: gem.createdAt,
      },
    ];
  });
  return items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** Friends' uncollected gems close enough to collect right now, nearest first. */
export function collectableGems(
  gems: Gem[],
  coords: Coordinates | null,
  isLocallyUnlocked: (id: string) => boolean
): Gem[] {
  if (!coords) return [];
  return gems
    .filter(
      (gem) =>
        !isGemOwner(gem) && !isGemCollected(gem, isLocallyUnlocked) && isWithinCollectRadius(coords, gem.coords)
    )
    .sort((a, b) => distanceMeters(coords, a.coords) - distanceMeters(coords, b.coords));
}
