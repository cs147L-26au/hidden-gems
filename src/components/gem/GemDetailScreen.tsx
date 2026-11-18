import { useEffect, useRef, useState } from "react";
import { Animated, Image, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { timeAgo } from "@/components/gem/GemCard";
import { OwnerMenuButton, OwnerMenuOverlay } from "@/components/gem/OwnerPostMenu";
import { ReplyList } from "@/components/gem/ReplyList";
import { TagChips } from "@/components/gem/TagChips";
import { GEM_PURPLE, GemStateIcon } from "@/components/icons/GemStateIcon";
import { PinIcon } from "@/components/icons/NavIcons";
import { useCollectFx } from "@/context/CollectFxContext";
import type { ViewHandle, WindowRect } from "@/context/CollectFxContext";
import type { Coordinates, Gem } from "@/data/types";
import type { LocationStatus } from "@/hooks/useLocation";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import {
  COLLECT_RADIUS_METERS,
  distanceMeters,
  formatDistance,
  isWithinCollectRadius,
} from "@/lib/distance";
import { openWalkingDirections } from "@/lib/directions";
import { collectBlockedMessage } from "@/lib/locationStatus";

interface GemDetailScreenProps {
  gem: Gem;
  isOwner: boolean;
  /** A friend's gem that's already in the Chest. */
  collected: boolean;
  locationStatus: LocationStatus;
  userCoords: Coordinates | null;
  onCollect: () => void;
  onReturnToMap: () => void;
}

const REVEAL_MS = 650;
const HANDLE_SIZE = 56;
/** Top bar and action bar cap text growth so the scrolling content keeps room; the rest scales fully. */
const CHROME_MAX_SCALE = 1.5;

function BackChevron() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d="M15 5l-7 7 7 7" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function WalkIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Circle cx={13} cy={4.5} r={1.8} fill="#ffffff" />
      <Path
        d="M10 21l2-6 3 3v3M9 12l2-4 4 2 2 3M11 8l-3 2v3"
        stroke="#ffffff"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function CheckIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#9FE3B8" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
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
 * - Uncollected (friend's): title, description, tags and distance; the
 *   photo is blurred and the place name hidden. One Collect button, plus
 *   a crystal you can drag onto the Chest tab — both run the same check.
 * - Collected: clear photo and location, a quiet "Collected" note.
 * - The user's own: opens clear, with the author-only ••• menu.
 */
export function GemDetailScreen({
  gem,
  isOwner,
  collected,
  locationStatus,
  userCoords,
  onCollect,
  onReturnToMap,
}: GemDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const fx = useCollectFx();
  const revealed = isOwner || collected;

  const [actionBarHeight, setActionBarHeight] = useState(0);
  const [showBlur, setShowBlur] = useState(!revealed);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const blurOpacity = useRef(new Animated.Value(revealed ? 0 : 1)).current;
  const handleRef = useRef<ViewHandle>(null);

  // Clear the blur in place the moment the gem is collected.
  useEffect(() => {
    if (!revealed || !showBlur) return;
    if (reduceMotion) {
      blurOpacity.setValue(0);
      setShowBlur(false);
      return;
    }
    Animated.timing(blurOpacity, { toValue: 0, duration: REVEAL_MS, useNativeDriver: true }).start(() =>
      setShowBlur(false)
    );
  }, [revealed, showBlur, reduceMotion, blurOpacity]);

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

  const radiusText = formatDistance(COLLECT_RADIUS_METERS);
  let statusText: string;
  if (eligible) statusText = "You're close enough. Tap Collect or drag the gem to your Chest.";
  else if (distance !== null) statusText = `Too far to collect — get within ${radiusText}.`;
  else statusText = collectBlockedMessage(locationStatus) ?? "Finding your location…";

  const showActionBar = !revealed;

  return (
    <View style={styles.container}>
      <View style={[styles.flex, { paddingTop: insets.top }]}>
        <View style={styles.topBar}>
          <Pressable
            style={({ pressed }) => [styles.returnButton, pressed && styles.returnButtonPressed]}
            onPress={onReturnToMap}
            hitSlop={6}
            accessibilityRole="button"
          >
            <BackChevron />
            <Text style={styles.returnText} maxFontSizeMultiplier={CHROME_MAX_SCALE}>
              Return to Map
            </Text>
          </Pressable>
          {isOwner && <OwnerMenuButton onPress={() => setMenuOpen(true)} />}
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: (showActionBar ? actionBarHeight : 0) + 24 },
          ]}
        >
          <View style={styles.authorRow}>
            <Image source={{ uri: gem.ownerAvatarUrl }} style={styles.avatar} />
            <View style={styles.authorText}>
              <Text style={styles.name}>{gem.ownerName}</Text>
              <Text style={styles.meta}>{timeAgo(gem.createdAt)}</Text>
            </View>
          </View>

          <View>
            <View style={styles.photoCard}>
              <Image
                source={{ uri: gem.photoUrl }}
                style={styles.photo}
                accessibilityLabel={revealed ? `Photo of ${gem.locationLabel}` : undefined}
              />
              {showBlur && (
                <Animated.View
                  style={[styles.fill, { opacity: blurOpacity }]}
                  pointerEvents="none"
                  accessibilityLabel="Blurred photo"
                >
                  <Image source={{ uri: gem.photoUrl }} style={styles.photo} blurRadius={40} />
                  <View style={styles.blurScrim} />
                </Animated.View>
              )}
            </View>
            {!revealed && <Text style={styles.photoCaption}>Photo revealed after collecting.</Text>}
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.title} accessibilityRole="header">
              {gem.title}
            </Text>
            <View style={styles.metaRow}>
              {collected && (
                <View style={styles.inlineRow} accessibilityLabel="Status: Collected">
                  <CheckIcon />
                  <Text style={styles.collected}>Collected</Text>
                </View>
              )}
              {distance !== null && (
                <Text style={styles.distance}>{formatDistance(distance)} away</Text>
              )}
              {/* Opens the device's Maps app with walking directions (coordinates
                  only, so an uncollected gem's place name stays hidden). */}
              <Pressable
                style={({ pressed }) => [styles.takeMeThere, pressed && styles.takeMeTherePressed]}
                onPress={() => openWalkingDirections(gem.coords)}
                accessibilityRole="button"
                accessibilityHint="Opens walking directions in Maps"
              >
                <WalkIcon />
                <Text style={styles.takeMeThereText}>Take me there</Text>
              </Pressable>
            </View>
            {revealed && (
              <View style={styles.inlineRow}>
                <PinIcon color="#C9C6DA" size={15} />
                <Text style={styles.location}>{gem.locationLabel}</Text>
              </View>
            )}
          </View>

          <Text style={styles.description}>{gem.description}</Text>

          <TagChips tags={gem.tags} />


          {revealed && <ReplyList replies={gem.replies} />}
        </ScrollView>
      </View>

      {showActionBar && (
        <View
          style={styles.actionBar}
          onLayout={(event) => setActionBarHeight(event.nativeEvent.layout.height)}
        >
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
              {...pan.panHandlers}
            >
              <GemStateIcon gem={gem} collected={false} size={HANDLE_SIZE - 14} />
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.collectButton,
                !eligible && styles.collectButtonDisabled,
                pressed && eligible && styles.collectButtonPressed,
              ]}
              disabled={!eligible}
              onPress={() => void handleCollectPress()}
              accessibilityRole="button"
              accessibilityState={{ disabled: !eligible }}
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
      )}

      {isOwner && menuOpen && <OwnerMenuOverlay top={insets.top + 60} onClose={() => setMenuOpen(false)} />}
    </View>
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
  fill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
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
    gap: 16,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  authorText: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 17,
  },
  meta: {
    color: "#A9A5C9",
    fontSize: 14,
  },
  inlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  location: {
    flexShrink: 1,
    color: "#C9C6DA",
    fontSize: 15,
  },
  photoCard: {
    borderRadius: 18,
    overflow: "hidden",
    aspectRatio: 4 / 3,
    backgroundColor: "#26243A",
  },
  photo: {
    width: "100%",
    height: "100%",
  },
  blurScrim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(16,14,30,0.25)",
  },
  photoCaption: {
    marginTop: 8,
    color: "#A9A5C9",
    fontSize: 14,
    textAlign: "center",
  },
  titleBlock: {
    gap: 6,
  },
  title: {
    color: "#ffffff",
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 14,
    rowGap: 4,
  },
  collected: {
    color: "#9FE3B8",
    fontSize: 15,
    fontWeight: "600",
  },
  distance: {
    color: "#E4D2FF",
    fontSize: 16,
    fontWeight: "700",
  },
  takeMeThere: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "rgba(203,163,255,0.7)",
  },
  takeMeTherePressed: {
    backgroundColor: "rgba(203,163,255,0.18)",
  },
  takeMeThereText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  description: {
    color: "#EDEBF5",
    fontSize: 17,
    lineHeight: 25,
  },
  actionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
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
