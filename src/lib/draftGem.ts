import type { AddGemDraft } from "@/context/AddGemDraftContext";
import type { Coordinates, Gem } from "@/data/types";
import { CURRENT_USER } from "@/lib/currentUser";
import { distanceMeters } from "@/lib/distance";

/** Fills in a draft from a posted gem, for editing it. */
export function draftFromGem(gem: Gem): AddGemDraft {
  return {
    coords: gem.coords,
    address: gem.address ?? null,
    locationLabel: gem.locationLabel,
    title: gem.title,
    description: gem.description,
    tags: gem.tags,
    photoUri: gem.photoUrl ?? null,
    song: gem.song ?? null,
    voiceMemo: gem.voiceMemo ?? null,
  };
}

/** Whether leaving would lose edits. */
export function draftHasChanges(draft: AddGemDraft, gem: Gem): boolean {
  return (
    // The map can settle a hair off the saved spot without being touched.
    (!!draft.coords && distanceMeters(draft.coords, gem.coords) > 1) ||
    draft.locationLabel !== gem.locationLabel ||
    draft.title !== gem.title ||
    draft.description !== gem.description ||
    draft.tags.join() !== gem.tags.join() ||
    draft.photoUri !== (gem.photoUrl ?? null) ||
    draft.song?.id !== gem.song?.id ||
    (gem.source === "supabase" && !!draft.song && !gem.supabaseSongSynced) ||
    draft.voiceMemo?.uri !== gem.voiceMemo?.uri ||
    (gem.source === "supabase" && !!draft.voiceMemo && !gem.voiceMemo?.path)
  );
}

/** Turns a draft into a gem. The preview and publishing share it, so they always match. */
export function gemFromDraft(
  draft: AddGemDraft,
  coords: Coordinates,
  metadata: Pick<Gem, "id" | "createdAt" | "replies"> &
    Partial<Pick<
      Gem,
      | "photoUrl"
      | "photoPath"
      | "previewPhotoUrl"
      | "previewPhotoPath"
      | "voiceMemo"
      | "source"
      | "supabaseSongSynced"
      | "supabaseAccess"
      | "ownerId"
      | "ownerName"
      | "ownerAvatarUrl"
    >>
): Gem {
  return {
    id: metadata.id,
    ownerId: metadata.ownerId ?? CURRENT_USER.id,
    ownerName: metadata.ownerName ?? CURRENT_USER.name,
    ownerAvatarUrl: metadata.ownerAvatarUrl ?? CURRENT_USER.avatarUrl,
    title: draft.title.trim(),
    coords,
    locationLabel: draft.locationLabel.trim(),
    address: draft.address ?? undefined,
    photoUrl: metadata.photoUrl,
    photoPath: metadata.photoPath,
    previewPhotoUrl: metadata.previewPhotoUrl,
    previewPhotoPath: metadata.previewPhotoPath,
    description: draft.description.trim(),
    song: draft.song ?? undefined,
    supabaseSongSynced: metadata.supabaseSongSynced,
    voiceMemo: metadata.voiceMemo,
    tags: draft.tags,
    createdAt: metadata.createdAt,
    replies: metadata.replies,
    source: metadata.source,
    supabaseAccess: metadata.supabaseAccess,
  };
}
