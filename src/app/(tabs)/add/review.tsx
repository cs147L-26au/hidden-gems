import { router } from "expo-router";
import { useRef, useState } from "react";
import type { ComponentRef } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddFlowActionBar, AddFlowHeader, addStyles, SecondaryButton } from "@/components/add/AddFlowChrome";
import { FriendPreview, PreviewToggle } from "@/components/add/FriendPreview";
import type { PreviewMode } from "@/components/add/FriendPreview";
import { useAuth } from "@/context/AuthContext";
import { detailsStepBlocker, locationStepBlocker, stepHref, useAddGemDraft } from "@/context/AddGemDraftContext";
import { useGems } from "@/context/GemsContext";
import type { Coordinates, Gem, VoiceMemo } from "@/data/types";
import { CURRENT_USER } from "@/lib/currentUser";
import { gemFromDraft } from "@/lib/draftGem";
import { deleteGemMedia, saveGemMedia } from "@/lib/gemMedia";
import {
  generateGemPreview,
  getGemVoiceMemoUrl,
  getGemPhotoUrl,
  getAuthenticatedProfile,
  getProfileAvatarUrl,
  IS_SUPABASE_CONFIGURED,
  removeGemPreviewFromSupabase,
  removeGemPhotoFromSupabase,
  removeGemVoiceMemoFromSupabase,
  updateSupabaseGemRow,
  uploadGemPhotoToSupabase,
  uploadGemVoiceMemoToSupabase,
} from "@/lib/supabase";

const NOT_CONNECTED_MESSAGE = "The database isn't set up, so this gem is saved on this phone only.";
const LOCAL_SAVE_RETRY_MESSAGE = "Gem saved to Supabase. Retry saving it on this device.";

function describePublishError(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (typeof error !== "object" || error === null) return String(error);

  const record = error as Record<string, unknown>;
  const details = ["message", "details", "hint", "code"]
    .map((field) => record[field])
    .filter((value): value is string => typeof value === "string");

  return details.length
    ? details.join(" · ")
    : `Unrecognized error object; fields: ${Object.keys(record).join(", ") || "none"}`;
}

export default function AddReviewStep() {
  const insets = useSafeAreaInsets();
  const { draft, editing } = useAddGemDraft();
  const { addGem, updateGem } = useGems();
  const { profile: activeProfile } = useAuth();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [mode, setMode] = useState<PreviewMode>("locked");
  const [previewedAt] = useState(() => new Date().toISOString());
  const [publishing, setPublishing] = useState(false);
  const [failureMessage, setFailureMessage] = useState<string | null>(null);
  const [pendingLocalGem, setPendingLocalGem] = useState<Gem | null>(null);
  // State updates too late to stop a fast double tap from posting twice.
  const publishingRef = useRef(false);
  const ownerIdentity = {
    ownerName: activeProfile?.username ?? CURRENT_USER.name,
    ownerAvatarUrl: getProfileAvatarUrl(activeProfile?.avatar_path) ?? "",
  };

  const blocker = locationStepBlocker(draft) ?? detailsStepBlocker(draft);
  // Says where a new post will end up, when that isn't "everywhere".
  const storageNote = editing
    ? null
    : !IS_SUPABASE_CONFIGURED
      ? NOT_CONNECTED_MESSAGE
      : null;

  const changeMode = (next: PreviewMode) => {
    setMode(next);
    // Start each view from the top, like opening the gem.
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  /** Copies the draft's files somewhere permanent. A failure leaves none behind. */
  const saveMedia = async (name: string, includeLocalMedia: boolean) => {
    const photoUrl = includeLocalMedia && draft.photoUri ? await saveGemMedia(draft.photoUri, name) : undefined;
    try {
      const voiceMemo: VoiceMemo | undefined = includeLocalMedia && draft.voiceMemo
        ? { ...draft.voiceMemo, uri: await saveGemMedia(draft.voiceMemo.uri, `${name}-memo`) }
        : undefined;
      return { photoUrl, voiceMemo };
    } catch (error) {
      deleteGemMedia(photoUrl);
      throw error;
    }
  };

  /** Inserts the row, uploads its photo, and returns remote ownership/media metadata. */
  const insertRemoteGem = async (coords: Coordinates) => {
    const { supabase, userId, profile } = await getAuthenticatedProfile();
    const { data, error } = await supabase
      .from("gems")
      .insert({
        title: draft.title.trim(),
        description: draft.description.trim(),
        location_label: draft.locationLabel.trim(),
        latitude: coords.latitude,
        longitude: coords.longitude,
        address: draft.address,
        tags: draft.tags,
        photo_path: null,
        song: draft.song ?? null,
        author_id: userId,
      })
      .select("id")
      .single();

    if (error) throw error;
    if (!data) throw new Error("Supabase did not return the saved gem ID.");

    let photoPath: string | undefined;
    let previewPhotoPath: string | undefined;
    let voiceMemoPath: string | undefined;
    let voiceMemo: VoiceMemo | undefined;
    try {
      if (draft.photoUri) {
        photoPath = await uploadGemPhotoToSupabase(draft.photoUri, data.id);
        const { data: photoUpdated, error: photoUpdateError } = await supabase
          .from("gems")
          .update({ photo_path: photoPath })
          .eq("id", data.id)
          .eq("author_id", userId)
          .select("id")
          .maybeSingle();
        if (photoUpdateError) throw photoUpdateError;
        if (!photoUpdated) throw new Error("The uploaded photo couldn't be attached to its gem.");
        previewPhotoPath = await generateGemPreview(data.id);
      }
      if (draft.voiceMemo) {
        voiceMemoPath = await uploadGemVoiceMemoToSupabase(draft.voiceMemo.uri, data.id);
        await updateSupabaseGemRow(data.id, {
          voice_memo_path: voiceMemoPath,
          voice_memo_duration_sec: draft.voiceMemo.durationSec,
        });
        voiceMemo = {
          ...draft.voiceMemo,
          uri: await getGemVoiceMemoUrl(voiceMemoPath),
          path: voiceMemoPath,
        };
      }

      return {
        id: data.id,
        userId,
        username: profile.username,
        photoPath,
        previewPhotoPath,
        photoUrl: photoPath ? await getGemPhotoUrl(photoPath) : undefined,
        voiceMemo,
      };
    } catch (error) {
      const cleanupErrors: string[] = [];
      if (previewPhotoPath) {
        try {
          await removeGemPreviewFromSupabase(data.id, previewPhotoPath);
        } catch (cleanupError) {
          cleanupErrors.push(`preview cleanup failed: ${describePublishError(cleanupError)}`);
        }
      }
      if (photoPath) {
        try {
          await removeGemPhotoFromSupabase(photoPath);
        } catch (cleanupError) {
          cleanupErrors.push(`photo cleanup failed: ${describePublishError(cleanupError)}`);
        }
      }
      if (voiceMemoPath) {
        try {
          await removeGemVoiceMemoFromSupabase(data.id, voiceMemoPath);
        } catch (cleanupError) {
          cleanupErrors.push(`voice memo cleanup failed: ${describePublishError(cleanupError)}`);
        }
      }
      const { error: rowCleanupError } = await supabase
        .from("gems")
        .delete()
        .eq("id", data.id)
        .eq("author_id", userId);
      if (rowCleanupError) cleanupErrors.push(`gem cleanup failed: ${describePublishError(rowCleanupError)}`);
      throw new Error(
        [describePublishError(error), ...cleanupErrors].join(" · ")
      );
    }
  };

  /** Keeps the post's id, date and replies. */
  const saveEdits = async (gem: Gem, coords: Coordinates) => {
    const oldPhoto = gem.photoUrl;
    const photoChanged =
      draft.photoUri !== (oldPhoto ?? null) &&
      !(gem.source === "supabase" && /^https?:\/\//i.test(draft.photoUri ?? ""));

    if (gem.source === "supabase") {
      let photoPath = gem.photoPath;
      let previewPhotoPath = gem.previewPhotoPath;
      let photoUrl = oldPhoto;
      let uploadedPath: string | undefined;
      let uploadedVoiceMemoPath: string | undefined;
      let rowUpdated = false;
      const oldMemo = gem.voiceMemo?.uri;
      const oldVoiceMemoPath = gem.voiceMemo?.path ?? null;
      const memoChanged =
        draft.voiceMemo?.uri !== oldMemo ||
        (!!draft.voiceMemo && !oldVoiceMemoPath);
      let voiceMemoPath = oldVoiceMemoPath;
      let voiceMemo = gem.voiceMemo;

      try {
        if (memoChanged) {
          if (draft.voiceMemo) {
            uploadedVoiceMemoPath = await uploadGemVoiceMemoToSupabase(draft.voiceMemo.uri, gem.id);
            voiceMemoPath = uploadedVoiceMemoPath;
            voiceMemo = {
              ...draft.voiceMemo,
              uri: await getGemVoiceMemoUrl(uploadedVoiceMemoPath),
              path: uploadedVoiceMemoPath,
            };
          } else {
            voiceMemoPath = null;
            voiceMemo = undefined;
          }
        }
        if (photoChanged) {
          if (draft.photoUri) {
            uploadedPath = await uploadGemPhotoToSupabase(draft.photoUri, gem.id);
            photoPath = uploadedPath;
            previewPhotoPath = undefined;
            photoUrl = await getGemPhotoUrl(uploadedPath);
          } else {
            photoPath = undefined;
            previewPhotoPath = undefined;
            photoUrl = undefined;
          }
        }

        await updateSupabaseGemRow(gem.id, {
          title: draft.title.trim(),
          description: draft.description.trim(),
          location_label: draft.locationLabel.trim(),
          latitude: coords.latitude,
          longitude: coords.longitude,
          address: draft.address,
          tags: draft.tags,
          photo_path: photoPath ?? null,
          preview_photo_path: photoChanged ? null : previewPhotoPath ?? null,
          song: draft.song ?? null,
          voice_memo_path: voiceMemoPath,
          voice_memo_duration_sec: voiceMemoPath ? voiceMemo?.durationSec ?? null : null,
        });
        rowUpdated = true;
        if (uploadedPath) {
          previewPhotoPath = await generateGemPreview(gem.id);
        }
      } catch (error) {
        if (memoChanged) deleteGemMedia(voiceMemo?.uri);
        let safeToRemoveUploadedPhoto = !rowUpdated;
        const cleanupErrors: string[] = [];
        if (rowUpdated) {
          try {
            await updateSupabaseGemRow(gem.id, {
              title: gem.title,
              description: gem.description,
              location_label: gem.locationLabel,
              latitude: gem.coords.latitude,
              longitude: gem.coords.longitude,
              address: gem.address ?? null,
              tags: gem.tags,
              photo_path: gem.photoPath ?? null,
              preview_photo_path: gem.previewPhotoPath ?? null,
              song: gem.song ?? null,
              voice_memo_path: oldVoiceMemoPath,
              voice_memo_duration_sec: oldVoiceMemoPath ? gem.voiceMemo?.durationSec ?? null : null,
            });
            safeToRemoveUploadedPhoto = true;
          } catch (rollbackError) {
            cleanupErrors.push(`previous gem data couldn't be restored: ${describePublishError(rollbackError)}`);
          }
        }
        if (safeToRemoveUploadedPhoto && previewPhotoPath && previewPhotoPath !== gem.previewPhotoPath) {
          try {
            await removeGemPreviewFromSupabase(gem.id, previewPhotoPath);
          } catch (cleanupError) {
            cleanupErrors.push(`preview cleanup failed: ${describePublishError(cleanupError)}`);
          }
        }
        if (uploadedPath && safeToRemoveUploadedPhoto) {
          try {
            await removeGemPhotoFromSupabase(uploadedPath);
          } catch (cleanupError) {
            cleanupErrors.push(`uploaded photo cleanup failed: ${describePublishError(cleanupError)}`);
          }
        }
        if (uploadedVoiceMemoPath && safeToRemoveUploadedPhoto) {
          try {
            await removeGemVoiceMemoFromSupabase(gem.id, uploadedVoiceMemoPath);
          } catch (cleanupError) {
            cleanupErrors.push(`uploaded voice memo cleanup failed: ${describePublishError(cleanupError)}`);
          }
        }
        throw new Error([describePublishError(error), ...cleanupErrors].join(" · "));
      }

      updateGem(gemFromDraft(draft, coords, {
        ...gem,
        ...ownerIdentity,
        photoUrl,
        photoPath,
        previewPhotoPath,
        voiceMemo,
        supabaseSongSynced: true,
      }));

      let cleanupWarning: string | null = null;
      if (photoChanged && gem.photoPath) {
        try {
          await removeGemPhotoFromSupabase(gem.photoPath);
        } catch (error) {
          cleanupWarning = `Changes were saved, but the previous photo couldn't be removed: ${describePublishError(error)}`;
        }
      }
      if (photoChanged && gem.previewPhotoPath) {
        try {
          await removeGemPreviewFromSupabase(gem.id, gem.previewPhotoPath);
        } catch (error) {
          cleanupWarning = [
            cleanupWarning,
            `Changes were saved, but the previous preview couldn't be removed: ${describePublishError(error)}`,
          ].filter(Boolean).join(" ");
        }
      }
      if (memoChanged && oldVoiceMemoPath && oldVoiceMemoPath !== voiceMemoPath) {
        try {
          await removeGemVoiceMemoFromSupabase(gem.id, oldVoiceMemoPath);
        } catch (error) {
          cleanupWarning = [
            cleanupWarning,
            `Changes were saved, but the previous voice memo couldn't be removed: ${describePublishError(error)}`,
          ].filter(Boolean).join(" ");
        }
      }
      if (memoChanged) deleteGemMedia(oldMemo);
      if (cleanupWarning) Alert.alert("Changes saved", cleanupWarning);
      router.dismissTo({ pathname: "/gem/[id]", params: { id: gem.id } });
      return;
    }

    let photoUrl = oldPhoto;
    if (photoChanged) {
      // A new file name each time, so the old picture can't show from the image cache.
      photoUrl = draft.photoUri ? await saveGemMedia(draft.photoUri, `${gem.id}-${Date.now()}`) : undefined;
    }
    const oldMemo = gem.voiceMemo?.uri;
    const memoChanged = draft.voiceMemo?.uri !== oldMemo;
    let voiceMemo = gem.voiceMemo;
    if (memoChanged) {
      voiceMemo = draft.voiceMemo
        ? { ...draft.voiceMemo, uri: await saveGemMedia(draft.voiceMemo.uri, `${gem.id}-memo-${Date.now()}`) }
        : undefined;
    }
    updateGem(gemFromDraft(draft, coords, { ...gem, ...ownerIdentity, photoUrl, voiceMemo }));
    if (photoChanged) deleteGemMedia(oldPhoto);
    if (memoChanged) deleteGemMedia(oldMemo);
    router.dismissTo({ pathname: "/gem/[id]", params: { id: gem.id } });
  };

  const publish = async () => {
    if (publishingRef.current || blocker || !draft.coords) return;
    publishingRef.current = true;
    setPublishing(true);
    setFailureMessage(null);
    try {
      if (editing) {
        await saveEdits(editing, draft.coords);
        return;
      }

      let gemToSave = pendingLocalGem;
      if (!gemToSave) {
        // Save the files first: once the database has the gem, retrying must not add it twice.
        const localId = `gem-${Date.now()}`;
        const media = await saveMedia(localId, !IS_SUPABASE_CONFIGURED);
        let id = localId;
        let remoteGem: Awaited<ReturnType<typeof insertRemoteGem>> | undefined;
        if (IS_SUPABASE_CONFIGURED) {
          try {
            remoteGem = await insertRemoteGem(draft.coords);
            id = remoteGem.id;
          } catch (error) {
            deleteGemMedia(media.photoUrl);
            deleteGemMedia(media.voiceMemo?.uri);
            throw error;
          }
        }

        const newGem = gemFromDraft(draft, draft.coords, {
          ...media,
          ...ownerIdentity,
          ...(remoteGem && {
            ownerId: remoteGem.userId,
            photoPath: remoteGem.photoPath,
            previewPhotoPath: remoteGem.previewPhotoPath,
            photoUrl: remoteGem.photoUrl,
            voiceMemo: remoteGem.voiceMemo,
            supabaseSongSynced: true,
            source: "supabase",
            supabaseAccess: { isOwner: true, isCollected: false },
          }),
          id,
          createdAt: new Date().toISOString(),
          replies: [],
        });
        gemToSave = remoteGem ? { ...newGem, ownerName: remoteGem.username } : newGem;
        setPendingLocalGem(gemToSave);
      }

      try {
        await addGem(gemToSave);
      } catch {
        setFailureMessage(LOCAL_SAVE_RETRY_MESSAGE);
        return;
      }

      // Clear the steps first, so Android's back button can't reopen a posted gem.
      router.dismissAll();
      router.push({ pathname: "/add/published", params: { id: gemToSave.id } });
    } catch (error) {
      setFailureMessage(describePublishError(error));
    } finally {
      publishingRef.current = false;
      setPublishing(false);
    }
  };

  return (
    <View style={[addStyles.screen, { paddingTop: insets.top }]}>
      <AddFlowHeader
        step={3}
        title="Preview"
        onBack={publishing || pendingLocalGem ? undefined : () => router.back()}
      />

      {/* Stays put while the preview scrolls, so switching is always one tap. */}
      <PreviewToggle mode={mode} onChange={changeMode} />

      <ScrollView ref={scrollRef} style={styles.flex} contentContainerStyle={addStyles.scrollContent}>
        {draft.coords && (
          <FriendPreview
            gem={gemFromDraft(draft, draft.coords, {
              ...ownerIdentity,
              id: "preview",
              photoUrl: draft.photoUri ?? undefined,
              voiceMemo: draft.voiceMemo ?? undefined,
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
            disabled={publishing || !!pendingLocalGem}
          />
          <SecondaryButton
            grow
            label="Edit details"
            onPress={() => router.back()}
            disabled={publishing || !!pendingLocalGem}
          />
        </View>
      </ScrollView>

      <AddFlowActionBar
        // Editing covers the tab bar, which otherwise clears the home indicator.
        bottomInset={editing ? insets.bottom : 0}
        hint={failureMessage ?? blocker ?? storageNote}
        label={
          editing
            ? publishing
              ? "Saving…"
              : "Save changes"
            : publishing
              ? "Publishing…"
              : pendingLocalGem
                ? "Retry device save"
                : "Publish gem"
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
