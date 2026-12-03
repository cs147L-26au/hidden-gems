import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { ComponentRef, ReactNode, RefObject } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

import { GemStateIcon } from "@/components/icons/GemStateIcon";
import type { Gem } from "@/data/types";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { colors } from "@/theme/colors";

/** What a <View ref> resolves to (a native element with measureInWindow). */
export type ViewHandle = ComponentRef<typeof View>;

export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** idle: nothing happening · target: a gem is being dragged · hover: it's over the Chest */
export type DragPhase = "idle" | "target" | "hover";

interface CollectFxValue {
  /** Attach to the post's Chest target so drops and flights know where it is. */
  chestRef: RefObject<ViewHandle | null>;
  dragPhase: DragPhase;
  /** -1…1 wobble the Chest icon maps to a rotation. */
  jitter: Animated.Value;
  /** Brief static highlight on the Chest (arrival with Reduce Motion on). */
  chestHighlight: boolean;
  startDrag: (gem: Gem, from: WindowRect) => void;
  moveDrag: (dx: number, dy: number) => void;
  /** Resolves true when dropped on the Chest; otherwise the gem snaps back first. */
  endDrag: () => Promise<boolean>;
  /** Tap-to-collect feedback: pulse, then a small crystal flies into the Chest. */
  flyToChest: (gem: Gem, from: WindowRect) => void;
}

const GHOST_SIZE = 56;
/** Forgiving drop zone around the Chest icon. */
const DROP_SLOP = 28;

const CollectFxContext = createContext<CollectFxValue | null>(null);

function measure(ref: RefObject<ViewHandle | null>): Promise<WindowRect | null> {
  return new Promise((resolve) => {
    const node = ref.current;
    if (!node) return resolve(null);
    node.measureInWindow((x, y, width, height) =>
      resolve(width || height ? { x, y, width, height } : null)
    );
  });
}

const centerOf = (r: WindowRect) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });

/**
 * Owns the collect feedback that has to cross screens: the floating
 * crystal ("ghost") that follows a drag or flies to the Chest, and the
 * Chest target's highlight/jitter. Rendered at the root so the crystal
 * sits above whatever screen is showing.
 */
export function CollectFxProvider({ children }: { children: ReactNode }) {
  const reduceMotion = useReduceMotion();
  const chestRef = useRef<ViewHandle | null>(null);
  const chestRectRef = useRef<WindowRect | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const hoverRef = useRef(false);

  const [ghostGem, setGhostGem] = useState<Gem | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [dragPhase, setDragPhase] = useState<DragPhase>("idle");
  const [chestHighlight, setChestHighlight] = useState(false);

  const position = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const jitter = useRef(new Animated.Value(0)).current;

  const hideGhost = useCallback(() => {
    opacity.setValue(0);
    scale.setValue(1);
    setGhostGem(null);
    setShowHint(false);
  }, [opacity, scale]);

  const celebrate = useCallback(() => {
    if (reduceMotion) {
      setChestHighlight(true);
      setTimeout(() => setChestHighlight(false), 700);
      return;
    }
    jitter.setValue(0);
    Animated.sequence(
      [1, -1, 0.7, -0.7, 0.3, 0].map((to) =>
        Animated.timing(jitter, { toValue: to, duration: 55, useNativeDriver: true })
      )
    ).start();
  }, [reduceMotion, jitter]);

  const startDrag = useCallback(
    (gem: Gem, from: WindowRect) => {
      const topLeft = {
        x: from.x + from.width / 2 - GHOST_SIZE / 2,
        y: from.y + from.height / 2 - GHOST_SIZE / 2,
      };
      originRef.current = topLeft;
      hoverRef.current = false;
      position.setOffset(topLeft);
      position.setValue({ x: 0, y: 0 });
      scale.setValue(1.1);
      opacity.setValue(1);
      setGhostGem(gem);
      setShowHint(true);
      setDragPhase("target");
      void measure(chestRef).then((rect) => {
        chestRectRef.current = rect;
      });
    },
    [position, scale, opacity]
  );

  const moveDrag = useCallback(
    (dx: number, dy: number) => {
      const origin = originRef.current;
      if (!origin) return;
      position.setValue({ x: dx, y: dy });
      const chest = chestRectRef.current;
      if (!chest) return;
      const cx = origin.x + dx + GHOST_SIZE / 2;
      const cy = origin.y + dy + GHOST_SIZE / 2;
      const over =
        cx >= chest.x - DROP_SLOP &&
        cx <= chest.x + chest.width + DROP_SLOP &&
        cy >= chest.y - DROP_SLOP &&
        cy <= chest.y + chest.height + DROP_SLOP;
      if (over !== hoverRef.current) {
        hoverRef.current = over;
        setDragPhase(over ? "hover" : "target");
      }
    },
    [position]
  );

  const endDrag = useCallback((): Promise<boolean> => {
    const origin = originRef.current;
    const chest = chestRectRef.current;
    const dropped = hoverRef.current && !!chest && !!origin;
    originRef.current = null;
    hoverRef.current = false;
    setDragPhase("idle");
    setShowHint(false);
    position.flattenOffset();

    if (dropped && chest) {
      // The drop is the arrival: shrink straight into the Chest.
      const c = centerOf(chest);
      Animated.parallel([
        Animated.timing(position, {
          toValue: { x: c.x - GHOST_SIZE / 2, y: c.y - GHOST_SIZE / 2 },
          duration: 140,
          useNativeDriver: false,
        }),
        Animated.timing(scale, { toValue: 0.3, duration: 140, useNativeDriver: false }),
        Animated.timing(opacity, { toValue: 0, duration: 160, useNativeDriver: false }),
      ]).start(hideGhost);
      celebrate();
      return Promise.resolve(true);
    }

    // Missed: snap back to where the drag started.
    return new Promise((resolve) => {
      if (!origin || reduceMotion) {
        hideGhost();
        return resolve(false);
      }
      Animated.spring(position, {
        toValue: origin,
        useNativeDriver: false,
        speed: 22,
        bounciness: 6,
      }).start(() => {
        hideGhost();
        resolve(false);
      });
    });
  }, [position, scale, opacity, hideGhost, celebrate, reduceMotion]);

  const flyToChest = useCallback(
    (gem: Gem, from: WindowRect) => {
      void measure(chestRef).then((chest) => {
        if (reduceMotion || !chest) {
          celebrate();
          return;
        }
        const start = {
          x: from.x + from.width / 2 - GHOST_SIZE / 2,
          y: from.y + from.height / 2 - GHOST_SIZE / 2,
        };
        const end = centerOf(chest);
        position.setOffset({ x: 0, y: 0 });
        position.setValue(start);
        scale.setValue(1);
        opacity.setValue(1);
        setGhostGem(gem);
        Animated.sequence([
          // Brief pulse on the gem itself…
          Animated.timing(scale, { toValue: 1.35, duration: 140, useNativeDriver: false }),
          Animated.timing(scale, { toValue: 0.9, duration: 120, useNativeDriver: false }),
          // …then a small crystal flies down into the Chest.
          Animated.parallel([
            Animated.timing(position, {
              toValue: { x: end.x - GHOST_SIZE / 2, y: end.y - GHOST_SIZE / 2 },
              duration: 520,
              easing: Easing.inOut(Easing.cubic),
              useNativeDriver: false,
            }),
            Animated.timing(scale, { toValue: 0.4, duration: 520, useNativeDriver: false }),
          ]),
        ]).start(() => {
          hideGhost();
          celebrate();
        });
      });
    },
    [reduceMotion, celebrate, position, scale, opacity, hideGhost]
  );

  const value = useMemo(
    () => ({
      chestRef,
      dragPhase,
      jitter,
      chestHighlight,
      startDrag,
      moveDrag,
      endDrag,
      flyToChest,
    }),
    [dragPhase, jitter, chestHighlight, startDrag, moveDrag, endDrag, flyToChest]
  );

  return (
    <CollectFxContext.Provider value={value}>
      {children}
      {ghostGem && (
        <View style={styles.layer} pointerEvents="none">
          <Animated.View
            style={[
              styles.ghost,
              {
                opacity,
                transform: [{ translateX: position.x }, { translateY: position.y }, { scale }],
              },
            ]}
          >
            {showHint && (
              <View style={styles.hint}>
                <Text style={styles.hintText} maxFontSizeMultiplier={1.3}>
                  Drag to Chest
                </Text>
              </View>
            )}
            <GemStateIcon gem={ghostGem} collected={false} size={GHOST_SIZE} />
          </Animated.View>
        </View>
      )}
    </CollectFxContext.Provider>
  );
}

export function useCollectFx(): CollectFxValue {
  const ctx = useContext(CollectFxContext);
  if (!ctx) throw new Error("useCollectFx must be used within a CollectFxProvider");
  return ctx;
}

const styles = StyleSheet.create({
  layer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  ghost: {
    position: "absolute",
    left: 0,
    top: 0,
    width: GHOST_SIZE,
    height: GHOST_SIZE,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.purple,
    shadowOpacity: 0.6,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  hint: {
    position: "absolute",
    bottom: GHOST_SIZE + 6,
    width: 140,
    alignItems: "center",
  },
  hintText: {
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.navy,
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
});
