import { router } from "expo-router";
import { useRef, useState } from "react";
import type { ComponentRef } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddFlowActionBar, AddFlowHeader, addStyles, SecondaryButton } from "@/components/add/AddFlowChrome";
import { FriendPreview, PreviewToggle } from "@/components/add/FriendPreview";
import type { PreviewMode } from "@/components/add/FriendPreview";
import { detailsStepBlocker, locationStepBlocker, stepHref, useAddGemDraft } from "@/context/AddGemDraftContext";
import { useGems } from "@/context/GemsContext";
import type { Coordinates, Gem } from "@/data/types";
import { gemFromDraft } from "@/lib/draftGem";
import { deleteGemMedia, saveGemMedia } from "@/lib/gemMedia";

export default function AddReviewStep() {
  const insets = useSafeAreaInsets();
  const { draft, editing } = useAddGemDraft();
  const { addGem, updateGem } = useGems();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [mode, setMode] = useState<PreviewMode>("locked");
  const [previewedAt] = useState(() => new Date().toISOString());
  const [publishing, setPublishing] = useState(false);
  const [failed, setFailed] = useState(false);
  // State updates too late to stop a fast double tap from posting twice.
  const publishingRef = useRef(false);

  const blocker = locationStepBlocker(draft) ?? detailsStepBlocker(draft);

  const changeMode = (next: PreviewMode) => {
    setMode(next);
    // Start each view from the top, like opening the gem.
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  /** Keeps the post's id, date and replies. */
  const saveEdits = async (gem: Gem, coords: Coordinates) => {
    const oldPhoto = gem.photoUrl;
    const photoChanged = draft.photoUri !== (oldPhoto ?? null);
    let photoUrl = oldPhoto;
    if (photoChanged) {
      // A new file name each time, so the old picture can't show from the image cache.
      photoUrl = draft.photoUri ? await saveGemMedia(draft.photoUri, `${gem.id}-${Date.now()}`) : undefined;
    }
    updateGem(gemFromDraft(draft, coords, { ...gem, photoUrl }));
    if (photoChanged) deleteGemMedia(oldPhoto);
    router.dismissTo({ pathname: "/gem/[id]", params: { id: gem.id } });
  };

  const publish = async () => {
    if (publishingRef.current || blocker || !draft.coords) return;
    publishingRef.current = true;
    setPublishing(true);
    setFailed(false);
    try {
      if (editing) {
        await saveEdits(editing, draft.coords);
        return;
      }
      const id = `gem-${Date.now()}`;
      const photoUrl = draft.photoUri ? await saveGemMedia(draft.photoUri, id) : undefined;
      addGem(gemFromDraft(draft, draft.coords, { id, photoUrl, createdAt: new Date().toISOString(), replies: [] }));
      // Clear the steps first, so Android's back button can't reopen a posted gem.
      router.dismissAll();
      router.push({ pathname: "/add/published", params: { id } });
    } catch {
      publishingRef.current = false;
      setPublishing(false);
      setFailed(true);
    }
  };

  return (
    <View style={[addStyles.screen, { paddingTop: insets.top }]}>
      <AddFlowHeader step={3} title="Preview" onBack={() => router.back()} />

      {/* Stays put while the preview scrolls, so switching is always one tap. */}
      <PreviewToggle mode={mode} onChange={changeMode} />

      <ScrollView ref={scrollRef} style={styles.flex} contentContainerStyle={addStyles.scrollContent}>
        {draft.coords && (
          <FriendPreview
            gem={gemFromDraft(draft, draft.coords, {
              id: "preview",
              photoUrl: draft.photoUri ?? undefined,
              createdAt: editing?.createdAt ?? previewedAt,
              replies: editing?.replies ?? [],
            })}
            mode={mode}
          />
        )}

        <View style={styles.edits}>
          <SecondaryButton
            grow
            label="Edit location"
            onPress={() => router.dismissTo(stepHref(editing, "location"))}
            disabled={publishing}
          />
          <SecondaryButton grow label="Edit details" onPress={() => router.back()} disabled={publishing} />
        </View>
      </ScrollView>

      <AddFlowActionBar
        hint={failed ? "Couldn't save your picture. Try again, or go back and change it." : blocker}
        label={
          editing ? (publishing ? "Saving…" : "Save changes") : publishing ? "Publishing…" : "Publish gem"
        }
        disabled={publishing || !!blocker}
        onPress={() => void publish()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  note: {
    color: "#A9A5C9",
    fontSize: 14,
    lineHeight: 19,
    textAlign: "center",
  },
  edits: {
    flexDirection: "row",
    gap: 10,
  },
});
