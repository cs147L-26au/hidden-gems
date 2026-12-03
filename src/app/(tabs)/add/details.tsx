import { router } from "expo-router";
import { useCallback, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  AddFlowActionBar,
  AddFlowHeader,
  addStyles,
  DarkTextInput,
  Field,
  SecondaryButton,
} from "@/components/add/AddFlowChrome";
import { SongPicker } from "@/components/add/SongPicker";
import { VoiceMemoField } from "@/components/add/VoiceMemoField";
import { MusicIcon } from "@/components/gem/AudioIcons";
import { SongCard } from "@/components/gem/SongCard";
import { TagToggle } from "@/components/gem/TagToggle";
import { CameraIcon, PhotoIcon } from "@/components/icons/MediaIcons";
import {
  DESCRIPTION_MAX,
  detailsStepBlocker,
  MAX_TAGS,
  stepHref,
  TAG_MAX,
  TITLE_MAX,
  useAddGemDraft,
} from "@/context/AddGemDraftContext";
import type { VoiceMemo } from "@/data/types";
import { pauseActiveAudio } from "@/lib/activeAudio";
import { comingSoon } from "@/lib/comingSoon";
import { HAS_IMAGE_PICKER, SONGS_ENABLED } from "@/lib/nativeFeatures";
import { pickPhoto, takePhoto } from "@/lib/pickPhoto";
import { COMMON_TAGS } from "@/lib/tags";

/** "#Late Night" → "late-night", matching how tags read elsewhere. */
function cleanTag(text: string): string {
  return text.trim().replace(/^#+/, "").trim().replace(/\s+/g, "-").toLowerCase();
}

export default function AddDetailsStep() {
  const insets = useSafeAreaInsets();
  const { draft, editing, update } = useAddGemDraft();
  const [tagText, setTagText] = useState("");
  const [picking, setPicking] = useState(false);
  const [songPickerOpen, setSongPickerOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const setVoiceMemo = useCallback((voiceMemo: VoiceMemo | null) => update({ voiceMemo }), [update]);

  const addTag = () => {
    const tag = cleanTag(tagText);
    setTagText("");
    if (!tag || draft.tags.includes(tag) || draft.tags.length >= MAX_TAGS) return;
    update({ tags: [...draft.tags, tag] });
  };

  const toggleTag = (tag: string) => {
    if (draft.tags.includes(tag)) update({ tags: draft.tags.filter((other) => other !== tag) });
    else if (draft.tags.length < MAX_TAGS) update({ tags: [...draft.tags, tag] });
  };

  const addPhoto = async (getPhoto: () => Promise<string | null>) => {
    setPicking(true);
    try {
      const photoUri = await getPhoto();
      if (photoUri) update({ photoUri });
    } catch {
      Alert.alert("Couldn't add that photo", "Please try again or choose a different one.");
    } finally {
      setPicking(false);
    }
  };

  const handleContinue = () => {
    // Keep a tag that was typed but not added yet.
    addTag();
    router.push(stepHref(editing, "review"));
  };

  const blocker = detailsStepBlocker(draft);

  return (
    <KeyboardAvoidingView
      style={[addStyles.screen, { paddingTop: insets.top }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <AddFlowHeader step={2} title="Gem Details" onBack={() => router.back()} />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={addStyles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Field
          label="Title"
          helper="The title will be visible even when locked, so hint at the spot without naming it."
          count={{ value: draft.title.length, max: TITLE_MAX }}
        >
          <DarkTextInput
            value={draft.title}
            onChangeText={(title) => update({ title })}
            placeholder="e.g. A quiet bench with the best sunset"
            maxLength={TITLE_MAX}
            returnKeyType="done"
            accessibilityLabel="Title"
          />
        </Field>

        <Field
          label="Description"
          helper="Hidden until a friend collects your gem."
          count={{ value: draft.description.length, max: DESCRIPTION_MAX }}
        >
          <DarkTextInput
            value={draft.description}
            onChangeText={(description) => update({ description })}
            placeholder="What makes it special?"
            maxLength={DESCRIPTION_MAX}
            multiline
            accessibilityLabel="Description"
          />
        </Field>

        <Field label="Photo (optional)" helper="It stays blurred until a friend collects your gem.">
          {draft.photoUri && (
            <Image source={{ uri: draft.photoUri }} style={styles.photo} accessibilityLabel="Your photo" />
          )}
          {HAS_IMAGE_PICKER ? (
            <View style={styles.row}>
              <SecondaryButton
                grow
                label="Photo library"
                icon={<PhotoIcon />}
                onPress={() => void addPhoto(pickPhoto)}
                disabled={picking}
              />
              <SecondaryButton
                grow
                label="Take photo"
                icon={<CameraIcon />}
                onPress={() => void addPhoto(takePhoto)}
                disabled={picking}
              />
            </View>
          ) : (
            <SecondaryButton label="Add photo" icon={<PhotoIcon />} onPress={() => comingSoon("Adding a photo")} />
          )}
          {draft.photoUri && (
            <SecondaryButton
              label="Remove photo"
              onPress={() => update({ photoUri: null })}
              disabled={picking}
            />
          )}
        </Field>

        <Field label="Song (optional)" helper="Hidden until a friend collects your gem.">
          {draft.song && <SongCard song={draft.song} />}
          <SecondaryButton
            label={draft.song ? "Change song" : "Add a song"}
            icon={<MusicIcon />}
            onPress={() => {
              if (!SONGS_ENABLED) {
                comingSoon("Adding a song");
                return;
              }
              pauseActiveAudio();
              setSongPickerOpen(true);
            }}
          />
          {draft.song && <SecondaryButton label="Remove song" onPress={() => update({ song: null })} />}
          <SongPicker
            visible={songPickerOpen}
            onClose={() => setSongPickerOpen(false)}
            onSelect={(song) => {
              update({ song });
              setSongPickerOpen(false);
            }}
          />
        </Field>

        <Field label="Voice memo (optional)" helper="Up to 1 minute. Hidden until a friend collects your gem.">
          <VoiceMemoField memo={draft.voiceMemo} onChange={setVoiceMemo} onBusyChange={setRecording} />
        </Field>

        <Field label="Tags (optional)" helper={`Everyone can see these. Up to ${MAX_TAGS}. Use them to hint at the spot.`}>
          {/* Common tags to tap, with any of their own listed first. */}
          <View style={styles.tags}>
            {[...draft.tags.filter((tag) => !COMMON_TAGS.includes(tag)), ...COMMON_TAGS].map((tag) => {
              const selected = draft.tags.includes(tag);
              return (
                <TagToggle
                  key={tag}
                  tag={tag}
                  selected={selected}
                  disabled={!selected && draft.tags.length >= MAX_TAGS}
                  onPress={() => toggleTag(tag)}
                />
              );
            })}
          </View>
          {draft.tags.length < MAX_TAGS && (
            <View style={styles.row}>
              <DarkTextInput
                style={styles.flex}
                value={tagText}
                onChangeText={setTagText}
                onSubmitEditing={addTag}
                submitBehavior="submit"
                placeholder="Or add your own"
                maxLength={TAG_MAX}
                autoCapitalize="none"
                returnKeyType="done"
                accessibilityLabel="New tag"
              />
              <SecondaryButton label="Add tag" onPress={addTag} disabled={!cleanTag(tagText)} />
            </View>
          )}
        </Field>
      </ScrollView>

      <AddFlowActionBar
        // Editing covers the tab bar, which otherwise clears the home indicator.
        bottomInset={editing ? insets.bottom : 0}
        hint={recording ? "Stop recording to continue." : blocker}
        label="Review"
        disabled={!!blocker || picking || recording}
        onPress={handleContinue}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  photo: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: 18,
    backgroundColor: "#26243A",
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
});
