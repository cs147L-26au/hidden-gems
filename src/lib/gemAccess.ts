import type { Coordinates, Gem } from "@/data/types";
import { isOwnGem } from "@/lib/currentUser";
import {
  getAuthenticatedUser,
  getProfileAvatarUrl,
  type VisibleGemRow,
} from "@/lib/supabase";

export function mapVisibleGem(
  row: VisibleGemRow,
  userId: string,
  photoPath?: string,
  photoUrl?: string,
  previewPhotoPath?: string,
  previewPhotoUrl?: string
): Gem {
  const isOwner = row.is_owner || row.author_id === userId;

  return {
    id: row.id,
    ownerId: isOwner ? userId : (row.author_id ?? ""),
    ownerName: row.username?.trim() || "Hidden Gems user",
    ownerAvatarUrl: getProfileAvatarUrl(row.avatar_path) ?? "",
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
    previewPhotoPath,
    previewPhotoUrl,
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

export function isGemOwnedBy(gem: Gem, userId?: string): boolean {
  return !!userId &&
    gem.source === "supabase" &&
    gem.ownerId === userId &&
    isGemOwner(gem);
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
  const { supabase } = await getAuthenticatedUser();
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
