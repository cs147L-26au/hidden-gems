import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet, View } from "react-native";

const DOT_SIZE = 16;
const RING_SIZE = 36;
const PULSE_COLOR = "#2F7DFF";

/**
 * The current user's own position on the map: a blue dot with a white
 * outline and a pulsing ring around it, visually distinct from the
 * rock/crystal gem badges. Respects reduced-motion by swapping the
 * animated pulse for a plain static ring.
 */
export function UserLocationDot() {
  const pulse = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduceMotion
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    pulse.setValue(0);
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1600, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.3] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] });

  return (
    <View style={styles.container}>
      {reduceMotion ? (
        <View style={styles.staticRing} />
      ) : (
        <Animated.View style={[styles.pulseRing, { transform: [{ scale }], opacity }]} />
      )}
      <View style={styles.dot} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  pulseRing: {
    position: "absolute",
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    backgroundColor: PULSE_COLOR,
  },
  staticRing: {
    position: "absolute",
    width: RING_SIZE * 0.72,
    height: RING_SIZE * 0.72,
    borderRadius: (RING_SIZE * 0.72) / 2,
    borderWidth: 2,
    borderColor: "rgba(47,125,255,0.45)",
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: PULSE_COLOR,
    borderWidth: 3,
    borderColor: "#ffffff",
  },
});
