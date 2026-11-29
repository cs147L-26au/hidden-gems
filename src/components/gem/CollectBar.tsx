import type { RefObject } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { GestureResponderHandlers } from "react-native";

import { GEM_PURPLE, GemStateIcon } from "@/components/icons/GemStateIcon";
import type { ViewHandle } from "@/context/CollectFxContext";
import type { Gem } from "@/data/types";
import { COLLECT_RADIUS_METERS, formatDistance } from "@/lib/distance";

const HANDLE_SIZE = 56;
/** Caps text growth so the post above keeps room. */
const CHROME_MAX_SCALE = 1.5;

export const READY_TO_COLLECT = "You're close enough. Tap Collect or drag the gem to your Chest.";
export const TOO_FAR_TO_COLLECT = `Too far to collect — get within ${formatDistance(COLLECT_RADIUS_METERS)}.`;

interface CollectBarProps {
  gem: Gem;
  eligible: boolean;
  statusText: string;
  onCollect?: () => void;
  /** The draggable crystal; the gem screen owns the drag itself. */
  handleRef?: RefObject<ViewHandle | null>;
  panHandlers?: GestureResponderHandlers;
  dragging?: boolean;
  /** Look only, for checking a gem before it's posted. */
  preview?: boolean;
}

/** What shows under an uncollected gem, on its screen and in the Add a Gem preview. */
export function CollectBar({
  gem,
  eligible,
  statusText,
  onCollect,
  handleRef,
  panHandlers,
  dragging = false,
  preview = false,
}: CollectBarProps) {
  return (
    <View style={styles.actionBar}>
      <Text
        style={[styles.statusText, eligible && styles.statusTextReady]}
        maxFontSizeMultiplier={CHROME_MAX_SCALE}
        accessibilityLiveRegion="polite"
      >
        {statusText}
      </Text>
      <View style={styles.actionRow}>
        <View
          ref={handleRef}
          collapsable={false}
          style={[styles.handle, !eligible && styles.handleDisabled, dragging && styles.handleDragging]}
          accessible
          accessibilityLabel={eligible ? "Gem. Drag to your Chest to collect." : "Gem"}
          {...panHandlers}
        >
          <GemStateIcon gem={gem} collected={false} size={HANDLE_SIZE - 14} />
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.collectButton,
            !eligible && styles.collectButtonDisabled,
            pressed && eligible && styles.collectButtonPressed,
          ]}
          disabled={!eligible || preview}
          onPress={onCollect}
          accessibilityRole="button"
          accessibilityState={{ disabled: !eligible || preview }}
          accessibilityHint={eligible ? "Adds this gem to your Chest" : statusText}
        >
          <Text
            style={[styles.collectText, !eligible && styles.collectTextDisabled]}
            maxFontSizeMultiplier={CHROME_MAX_SCALE}
          >
            Collect
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actionBar: {
    paddingTop: 12,
    paddingBottom: 12,
    paddingHorizontal: 16,
    gap: 10,
    backgroundColor: "#1C1A3A",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.12)",
  },
  statusText: {
    color: "#D8D5EA",
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
    textAlign: "center",
  },
  statusTextReady: {
    color: "#7CF0A8",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  handle: {
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: HANDLE_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(166,77,255,0.22)",
    borderWidth: 1.5,
    borderColor: "rgba(228,198,255,0.6)",
  },
  handleDisabled: {
    opacity: 0.45,
  },
  handleDragging: {
    opacity: 0.25,
  },
  collectButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 56,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 28,
    backgroundColor: GEM_PURPLE,
  },
  collectButtonDisabled: {
    backgroundColor: "#4A3D72",
  },
  collectButtonPressed: {
    opacity: 0.85,
  },
  collectText: {
    color: "#ffffff",
    fontSize: 19,
    fontWeight: "800",
  },
  collectTextDisabled: {
    color: "rgba(255,255,255,0.75)",
  },
});
