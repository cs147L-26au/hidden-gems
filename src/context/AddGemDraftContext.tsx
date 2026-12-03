import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { Href } from "expo-router";
import type { ReactNode } from "react";

import type { Coordinates, Gem, Song, VoiceMemo } from "@/data/types";
import { draftFromGem } from "@/lib/draftGem";

export const MAX_TAGS = 3;
export const TAG_MAX = 20;
export const TITLE_MAX = 80;
export const DESCRIPTION_MAX = 500;
export const LABEL_MAX = 60;

export interface AddGemDraft {
  /** Step 1: the spot under the map's center pin, plus what the app looked up. */
  coords: Coordinates | null;
  /** null while the lookup hasn't found anything (the gem still posts with coordinates). */
  address: string | null;
  locationLabel: string;
  /** Step 2 */
  title: string;
  description: string;
  tags: string[];
  photoUri: string | null;
  song: Song | null;
  voiceMemo: VoiceMemo | null;
}

const EMPTY_DRAFT: AddGemDraft = {
  coords: null,
  address: null,
  locationLabel: "",
  title: "",
  description: "",
  tags: [],
  photoUri: null,
  song: null,
  voiceMemo: null,
};

interface AddGemDraftContextValue {
  draft: AddGemDraft;
  /** The posted gem being edited; null when adding a new one. */
  editing: Gem | null;
  /** Changes on reset, so step 1 can start over with a fresh map. */
  draftId: number;
  update: (changes: Partial<AddGemDraft>) => void;
  reset: () => void;
}

const AddGemDraftContext = createContext<AddGemDraftContextValue | null>(null);

/**
 * The in-progress gem, shared by the Add tab's steps. It outlives the steps
 * themselves, so leaving the tab mid-draft and coming back keeps what was
 * entered; publishing clears it. Editing a gem uses its own provider.
 */
export function AddGemDraftProvider({ editing = null, children }: { editing?: Gem | null; children: ReactNode }) {
  const [draft, setDraft] = useState<AddGemDraft>(() => (editing ? draftFromGem(editing) : EMPTY_DRAFT));
  const [draftId, setDraftId] = useState(0);

  const update = useCallback((changes: Partial<AddGemDraft>) => {
    setDraft((prev) => ({ ...prev, ...changes }));
  }, []);
  const reset = useCallback(() => {
    setDraft(EMPTY_DRAFT);
    setDraftId((id) => id + 1);
  }, []);

  const value = useMemo(
    () => ({ draft, editing, draftId, update, reset }),
    [draft, editing, draftId, update, reset]
  );

  return <AddGemDraftContext.Provider value={value}>{children}</AddGemDraftContext.Provider>;
}

export function useAddGemDraft(): AddGemDraftContextValue {
  const ctx = useContext(AddGemDraftContext);
  if (!ctx) throw new Error("useAddGemDraft must be used within an AddGemDraftProvider");
  return ctx;
}

/** Both flows share their step screens, so each links to the next step in its own flow. */
export function stepHref(editing: Gem | null, step: "location" | "details" | "review"): Href {
  if (!editing) return step === "location" ? "/add" : `/add/${step}`;
  const params = { id: editing.id };
  if (step === "location") return { pathname: "/edit/[id]", params };
  return step === "details"
    ? { pathname: "/edit/[id]/details", params }
    : { pathname: "/edit/[id]/review", params };
}

/** What step 1 still needs; null when it's complete. */
export function locationStepBlocker(draft: AddGemDraft): string | null {
  if (!draft.coords) return "Move the map to pick a spot.";
  if (!draft.locationLabel.trim()) return "Name this spot to continue.";
  return null;
}

/** What step 2 still needs; null when it's complete. */
export function detailsStepBlocker(draft: AddGemDraft): string | null {
  if (!draft.title.trim()) return "Add a title to continue.";
  if (!draft.description.trim()) return "Add a description to continue.";
  return null;
}
