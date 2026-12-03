import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
import {
  DESCRIPTION_MAX,
  detailsStepBlocker,
  MAX_TAGS,
  stepHref,
  TAG_MAX,
  TITLE_MAX,
  useAddGemDraft,
} from "@/context/AddGemDraftContext";
import { PHOTO_SOURCE_HINT, pickPhoto } from "@/lib/pickPhoto";

/** "#Late Night" → "late-night", matching how tags read elsewhere. */
function cleanTag(text: string): string {
  return text.trim().replace(/^#+/, "").trim().replace(/\s+/g, "-").toLowerCase();
}

export default function AddDetailsStep() {
  const insets = useSafeAreaInsets();
  const { draft, editing, update } = useAddGemDraft();
  const [tagText, setTagText] = useState("");
  const [picking, setPicking] = useState(false);

  const addTag = () => {
    const tag = cleanTag(tagText);
    setTagText("");
    if (!tag || draft.tags.includes(tag) || draft.tags.length >= MAX_TAGS) return;
    update({ tags: [...draft.tags, tag] });
  };

  const choosePhoto = async () => {
    setPicking(true);
    try {
      const photoUri = await pickPhoto();
      if (photoUri) update({ photoUri });
    } catch {
      Alert.alert("Couldn't add that picture", "Please try again or choose a different one.");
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

        <Field label="Picture (optional)" helper={`It stays blurred until a friend collects your gem.`}>
          {draft.photoUri && (
            <Image source={{ uri: draft.photoUri }} style={styles.photo} accessibilityLabel="Your picture" />
          )}
          <SecondaryButton
            label={draft.photoUri ? "Change picture" : "Upload a picture"}
            onPress={() => void choosePhoto()}
            disabled={picking}
          />
          {draft.photoUri && (
            <SecondaryButton
              label="Remove picture"
              onPress={() => update({ photoUri: null })}
              disabled={picking}
            />
          )}
        </Field>

        <Field label="Tags (optional)" helper={`Everyone can see these. Up to ${MAX_TAGS}. Use them to hint at the spot.`}>
          {draft.tags.length > 0 && (
            <View style={styles.tags}>
              {draft.tags.map((tag) => (
                <Pressable
                  key={tag}
                  style={({ pressed }) => [styles.tag, pressed && styles.tagPressed]}
                  onPress={() => update({ tags: draft.tags.filter((other) => other !== tag) })}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove tag ${tag}`}
                >
                  <Text style={styles.tagText}>#{tag} ×</Text>
                </Pressable>
              ))}
            </View>
          )}
          {draft.tags.length < MAX_TAGS && (
            <View style={styles.row}>
              <DarkTextInput
                style={styles.flex}
                value={tagText}
                onChangeText={setTagText}
                onSubmitEditing={addTag}
                submitBehavior="submit"
                placeholder="e.g. sunset"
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
        hint={blocker} label="Review" disabled={!!blocker || picking} onPress={handleContinue} />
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
  tag: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: "rgba(203,163,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(203,163,255,0.45)",
  },
  tagPressed: {
    opacity: 0.7,
  },
  tagText: {
    color: "#E4D2FF",
    fontSize: 15,
    fontWeight: "600",
  },
});
