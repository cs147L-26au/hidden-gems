import type { Coordinates, Gem } from "@/data/types";
import { CURRENT_USER, CURRENT_USER_ID, isOwnGem } from "@/lib/currentUser";
import { getOrCreateAnonymousUser, type VisibleGemRow } from "@/lib/supabase";

export function mapVisibleGem(
  row: VisibleGemRow,
  userId: string,
  photoPath?: string,
  photoUrl?: string
): Gem {
  const isOwner = row.is_owner || row.author_id === userId;

  return {
    id: row.id,
    ownerId: isOwner ? CURRENT_USER_ID : (row.author_id ?? ""),
    ownerName: row.username?.trim() || (isOwner ? CURRENT_USER.name : "Hidden Gems user"),
    ownerAvatarUrl: isOwner ? CURRENT_USER.avatarUrl : "",
    source: "supabase",
    supabaseAccess: {
      isOwner,
      isCollected: row.is_collected,
    },
    title: row.title,
    coords: {
      latitude: row.latitude,
      longitude: row.longitude,
    },
    locationLabel: row.location_label ?? "",
    address: row.address ?? undefined,
    photoPath,
    photoUrl,
    description: row.description,
    tags: row.tags,
    createdAt: row.created_at,
    replies: [],
  };
}

export function isGemOwner(gem: Gem): boolean {
  return gem.source === "supabase"
    ? gem.supabaseAccess?.isOwner ?? false
    : isOwnGem(gem);
}

export function isGemCollected(gem: Gem, isLocallyUnlocked: (id: string) => boolean): boolean {
  return gem.source === "supabase"
    ? gem.supabaseAccess?.isCollected ?? false
    : isLocallyUnlocked(gem.id);
}

export async function collectSupabaseGem(
  gemId: string,
  coordinates: Coordinates
): Promise<boolean> {
  const { supabase } = await getOrCreateAnonymousUser();
  const { data, error } = await supabase.rpc("collect_gem", {
    p_gem_id: gemId,
    p_latitude: coordinates.latitude,
    p_longitude: coordinates.longitude,
  });
  if (error) throw error;
  return data;
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return String(error);
}
