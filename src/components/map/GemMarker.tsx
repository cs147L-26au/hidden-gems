import { useEffect, useRef } from "react";
import { Animated, Image, StyleSheet, View } from "react-native";

import { GemStateIcon } from "@/components/icons/GemStateIcon";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { isOwnGem } from "@/lib/currentUser";
import type { Gem } from "@/data/types";

interface GemMarkerProps {
  gem: Gem;
  collected: boolean;
  size?: number;
  /** Map variant: adds a drop shadow and a pointer tail so the pin's tip marks the spot. */
  pin?: boolean;
  /** Last gem opened or shown on the map: a soft pulsing halo (static with Reduce Motion). */
  selected?: boolean;
}

const TAIL_SIZE = 10;
const HALO_COLOR = "#A64DFF";

/**
 * Avatar + crystal badge shared by the map pin and the slider/Chest
 * cards, so a gem looks the same wherever it's opened from. Ring is
 * green for the user's own gems, white for friends'.
 */
export function GemMarker({ gem, collected, size = 48, pin = false, selected = false }: GemMarkerProps) {
  const ringColor = isOwnGem(gem) ? "#1FA64D" : "#ffffff";
  const reduceMotion = useReduceMotion();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!selected || reduceMotion) return;
    pulse.setValue(0);
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1400, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [selected, reduceMotion, pulse]);

  const haloSize = size + 14;
  const haloScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.2] });
  const haloOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] });

  return (
    <View style={[styles.container, pin && styles.pinShadow]}>
      <View style={{ width: size, height: size }}>
        {selected && (
          <Animated.View
            style={[
              styles.halo,
              {
                width: haloSize,
                height: haloSize,
                borderRadius: haloSize / 2,
                left: -7,
                top: -7,
              },
              reduceMotion
                ? styles.haloStatic
                : { opacity: haloOpacity, transform: [{ scale: haloScale }] },
            ]}
          />
        )}
        {gem.ownerAvatarUrl ? (
          <Image
            source={{ uri: gem.ownerAvatarUrl }}
            style={[
              styles.avatar,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: ringColor,
                borderWidth: pin ? 3 : 2,
              },
            ]}
          />
        ) : (
          <View
            style={[
              styles.avatar,
              styles.avatarPlaceholder,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: ringColor,
                borderWidth: pin ? 3 : 2,
              },
            ]}
          />
        )}
        <View style={styles.badge}>
          <GemStateIcon gem={gem} collected={collected} size={size * 0.52} />
        </View>
      </View>
      {pin && <View style={[styles.tail, { borderTopColor: ringColor }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  pinShadow: {
    shadowColor: "#1C1A3A",
    shadowOpacity: 0.35,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    // Room for the selected halo; constant so the pin tip never moves.
    paddingRight: 8,
    paddingLeft: 8,
    paddingTop: 8,
  },
  avatar: {
    backgroundColor: "#E6E1F2",
  },
  avatarPlaceholder: {
    backgroundColor: "#514D68",
  },
  halo: {
    position: "absolute",
    backgroundColor: HALO_COLOR,
  },
  haloStatic: {
    backgroundColor: "transparent",
    borderWidth: 3,
    borderColor: HALO_COLOR,
  },
  badge: {
    position: "absolute",
    bottom: -6,
    right: -9,
  },
  tail: {
    width: 0,
    height: 0,
    marginTop: -1,
    borderLeftWidth: TAIL_SIZE / 2 + 2,
    borderRightWidth: TAIL_SIZE / 2 + 2,
    borderTopWidth: TAIL_SIZE,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
});
