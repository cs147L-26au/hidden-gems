import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Keyboard,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { PrimaryButton } from "@/components/add/AddFlowChrome";
import { ChestTarget } from "@/components/gem/ChestTarget";
import { CollectBar, READY_TO_COLLECT, TOO_FAR_TO_COLLECT } from "@/components/gem/CollectBar";
import { GemPost } from "@/components/gem/GemPost";
import { ReplyComposer } from "@/components/gem/ReplyList";
import { OwnerMenuButton, OwnerMenuOverlay } from "@/components/gem/OwnerPostMenu";
import { useCollectFx } from "@/context/CollectFxContext";
import type { ViewHandle, WindowRect } from "@/context/CollectFxContext";
import type { Coordinates, Gem } from "@/data/types";
import type { LocationStatus } from "@/hooks/useLocation";
import { distanceMeters, isWithinCollectRadius } from "@/lib/distance";
import { collectBlockedMessage } from "@/lib/locationStatus";

interface GemDetailScreenProps {
  gem: Gem;
  isOwner: boolean;
  canManage?: boolean;
  /** A friend's gem that's already in the Chest. */
  collected: boolean;
  locationStatus: LocationStatus;
  userCoords: Coordinates | null;
  onCollect: () => void;
  /** Back to the screen this post was opened from. */
  onExit: () => void;
  /** Owner only. */
  onEdit: () => void;
  onDelete: () => void;
  onReply: (reply: { text: string; photoUri?: string }) => Promise<void>;
  onEditReply: (replyId: string, text: string) => void;
  onDeleteReply: (replyId: string) => void;
}

/** The top bar caps text growth so the post keeps room. */
const CHROME_MAX_SCALE = 1.5;

function BackChevron() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d="M15 5l-7 7 7 7" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function measure(view: ViewHandle | null): Promise<WindowRect | null> {
  return new Promise((resolve) => {
    if (!view) return resolve(null);
    view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

/**
 * One screen for every gem state.
 * - Uncollected (friend's): title, address, coordinates, tags and distance;
 *   the photo is blurred, and the place name and description are hidden.
 *   One Collect button, plus
 *   a crystal you can drag onto the Chest target — both run the same check.
 * - Collected: clear photo and location, a quiet "Collected" note.
 * - The user's own: opens clear, with the author-only ••• menu.
 */
export function GemDetailScreen({
  gem,
  isOwner,
  canManage = isOwner,
  collected,
  locationStatus,
  userCoords,
  onCollect,
  onExit,
  onEdit,
  onDelete,
  onReply,
  onEditReply,
  onDeleteReply,
}: GemDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const fx = useCollectFx();
  const revealed = isOwner || collected;

  const [actionBarHeight, setActionBarHeight] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [replying, setReplying] = useState(false);
  // Decided when the post opens, so the Chest stays to receive the gem.
  const [showChest] = useState(() => !revealed);
  const handleRef = useRef<ViewHandle>(null);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const distance = userCoords ? distanceMeters(userCoords, gem.coords) : null;
  const eligible = !revealed && !!userCoords && isWithinCollectRadius(userCoords, gem.coords);

  // Same proximity check and the same collect call for tap and drag.
  const collect = () => {
    if (!eligible) return;
    onCollect();
  };

  const handleCollectPress = async () => {
    if (!eligible) return;
    const from = await measure(handleRef.current);
    collect();
    if (from) fx.flyToChest(gem, from);
  };

  // PanResponder is created once; read the latest props through a ref.
  const latest = useRef({ eligible, collect, gem, fx });
  latest.current = { eligible, collect, gem, fx };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => latest.current.eligible,
      onMoveShouldSetPanResponder: () => latest.current.eligible,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        setDragging(true);
        void measure(handleRef.current).then((rect) => {
          if (rect) latest.current.fx.startDrag(latest.current.gem, rect);
        });
      },
      onPanResponderMove: (_e, g) => latest.current.fx.moveDrag(g.dx, g.dy),
      onPanResponderRelease: () => {
        void latest.current.fx.endDrag().then((dropped) => {
          if (dropped) latest.current.collect();
          setDragging(false);
        });
      },
      onPanResponderTerminate: () => {
        void latest.current.fx.endDrag().then(() => setDragging(false));
      },
    })
  ).current;

  let statusText: string;
  if (eligible) statusText = READY_TO_COLLECT;
  else if (distance !== null) statusText = TOO_FAR_TO_COLLECT;
  else statusText = collectBlockedMessage(locationStatus) ?? "Finding your location…";

  const showActionBar = !revealed;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={[styles.flex, { paddingTop: insets.top }]}>
        <View style={styles.topBar}>
          <Pressable
            style={({ pressed }) => [styles.returnButton, pressed && styles.returnButtonPressed]}
            onPress={onExit}
            hitSlop={6}
            accessibilityRole="button"
          >
            <BackChevron />
            <Text style={styles.returnText} maxFontSizeMultiplier={CHROME_MAX_SCALE}>
              Back
            </Text>
          </Pressable>
          {canManage && <OwnerMenuButton onPress={() => setMenuOpen(true)} />}
          {showChest && <ChestTarget />}
        </View>

        <ScrollView
          style={styles.flex}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: (showActionBar ? actionBarHeight : 0) + 24 },
          ]}
        >
          <GemPost
            gem={gem}
            revealed={revealed}
            collected={collected}
            distance={distance}
            onEditReply={onEditReply}
            onDeleteReply={onDeleteReply}
          />
        </ScrollView>
        {revealed && (
          <View
            style={[
              styles.replyComposerBar,
              { paddingBottom: keyboardVisible ? 10 : Math.max(insets.bottom, 12) },
            ]}
          >
            {replying ? (
              <ReplyComposer
                onReply={async (reply) => {
                  await onReply(reply);
                  setReplying(false);
                }}
                onCancel={() => setReplying(false)}
              />
            ) : (
              <PrimaryButton label="Reply" onPress={() => setReplying(true)} />
            )}
          </View>
        )}
      </View>

      {showActionBar && (
        <View
          style={[styles.actionBar, { paddingBottom: insets.bottom }]}
          onLayout={(event) => setActionBarHeight(event.nativeEvent.layout.height)}
        >
          <CollectBar
            gem={gem}
            eligible={eligible}
            statusText={statusText}
            onCollect={() => void handleCollectPress()}
            handleRef={handleRef}
            panHandlers={pan.panHandlers}
            dragging={dragging}
          />
        </View>
      )}

      {canManage && menuOpen && (
        <OwnerMenuOverlay
          top={insets.top + 60}
          onClose={() => setMenuOpen(false)}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#17161F",
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  returnButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingLeft: 10,
    paddingRight: 16,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  returnButtonPressed: {
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  returnText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  replyComposerBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: "#17161F",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.12)",
  },
  actionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    // Matches the collect bar, to fill in under it down to the screen's edge.
    backgroundColor: "#1C1A3A",
  },
});
