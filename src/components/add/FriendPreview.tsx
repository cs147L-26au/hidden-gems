import { Pressable, StyleSheet, Text, View } from "react-native";

import { ADD_BG, CHROME_MAX_SCALE } from "@/components/add/AddFlowChrome";
import { CollectBar, READY_TO_COLLECT, TOO_FAR_TO_COLLECT } from "@/components/gem/CollectBar";
import { GemPost } from "@/components/gem/GemPost";
import { GEM_PURPLE } from "@/components/icons/GemStateIcon";
import type { Gem } from "@/data/types";
import { useLocation } from "@/hooks/useLocation";
import { distanceMeters, isWithinCollectRadius } from "@/lib/distance";

export type PreviewMode = "locked" | "unlocked";

const MODES: { mode: PreviewMode; label: string }[] = [
  { mode: "locked", label: "Locked" },
  { mode: "unlocked", label: "Unlocked" },
];

/** Switches the preview between before and after a friend collects the gem. */
export function PreviewToggle({ mode, onChange }: { mode: PreviewMode; onChange: (mode: PreviewMode) => void }) {
  return (
    <View style={styles.toggle} accessibilityRole="radiogroup" accessibilityLabel="Preview">
      {MODES.map((option) => {
        const selected = option.mode === mode;
        return (
          <Pressable
            key={option.mode}
            style={({ pressed }) => [
              styles.option,
              selected && styles.optionSelected,
              pressed && !selected && styles.optionPressed,
            ]}
            onPress={() => onChange(option.mode)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityHint={
              option.mode === "locked" ? "Before a friend collects your gem" : "After a friend collects your gem"
            }
          >
            <Text
              style={[styles.optionText, selected && styles.optionTextSelected]}
              maxFontSizeMultiplier={CHROME_MAX_SCALE}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The real post (and Collect bar, when locked) as a friend would see it. Nothing in it can be tapped. */
export function FriendPreview({ gem, mode }: { gem: Gem; mode: PreviewMode }) {
  const { coords } = useLocation();
  // To a friend this isn't their own gem, so don't show the "my gem" crystal.
  const asFriend: Gem = { ...gem, ownerId: "preview-owner" };

  const unlocked = mode === "unlocked";
  const distance = coords ? distanceMeters(coords, gem.coords) : null;
  const eligible = !!coords && isWithinCollectRadius(coords, gem.coords);

  return (
    <View style={styles.frame} pointerEvents="none">
      <View style={styles.post}>
        <GemPost
          // Remounts on a switch, so a locked photo is blurred from the first frame.
          key={mode}
          gem={asFriend}
          revealed={unlocked}
          collected={unlocked}
          distance={distance}
          preview
        />
      </View>
      {!unlocked && (
        <CollectBar
          gem={asFriend}
          eligible={eligible}
          statusText={eligible ? READY_TO_COLLECT : TOO_FAR_TO_COLLECT}
          preview
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 4,
    borderRadius: 26,
    backgroundColor: "#26243A",
  },
  option: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },
  optionSelected: {
    backgroundColor: GEM_PURPLE,
  },
  optionPressed: {
    backgroundColor: "rgba(203,163,255,0.18)",
  },
  optionText: {
    color: "#C9C6DA",
    fontSize: 16,
    fontWeight: "700",
  },
  optionTextSelected: {
    color: "#ffffff",
  },
  frame: {
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: "rgba(203,163,255,0.45)",
    backgroundColor: ADD_BG,
    overflow: "hidden",
  },
  post: {
    padding: 16,
  },
});
