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
    draft.voiceMemo?.uri !== gem.voiceMemo?.uri
  );
}

/** Turns a draft into a gem. The preview and publishing share it, so they always match. */
export function gemFromDraft(
  draft: AddGemDraft,
  coords: Coordinates,
  { id, photoUrl, voiceMemo, createdAt, replies }: Pick<Gem, "id" | "photoUrl" | "voiceMemo" | "createdAt" | "replies">
): Gem {
  return {
    id,
    ownerId: CURRENT_USER.id,
    ownerName: CURRENT_USER.name,
    ownerAvatarUrl: CURRENT_USER.avatarUrl,
    title: draft.title.trim(),
    coords,
    locationLabel: draft.locationLabel.trim(),
    address: draft.address ?? undefined,
    photoUrl,
    description: draft.description.trim(),
    song: draft.song ?? undefined,
    voiceMemo,
    tags: draft.tags,
    createdAt,
    replies,
  };
}
