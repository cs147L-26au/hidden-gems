import { Animated, StyleSheet, Text, View } from "react-native";

import { ChestIcon } from "@/components/icons/NavIcons";
import { useCollectFx } from "@/context/CollectFxContext";
import { colors } from "@/theme/colors";

/**
 * Where a dragged or collected gem lands. It lights up while a gem is
 * dragged, fills in when the gem is over it, and jitters on arrival.
 */
export function ChestTarget() {
  const { chestRef, dragPhase, jitter, chestHighlight } = useCollectFx();
  const rotate = jitter.interpolate({ inputRange: [-1, 1], outputRange: ["-16deg", "16deg"] });
  const hover = dragPhase === "hover";
  const lit = dragPhase !== "idle" || chestHighlight;

  return (
    <Animated.View style={{ transform: [{ rotate }, { scale: hover ? 1.18 : 1 }] }}>
      <View
        ref={chestRef}
        collapsable={false}
        style={[styles.target, lit && styles.lit, (hover || chestHighlight) && styles.hover]}
        accessible
        accessibilityLabel="Your Chest"
      >
        <ChestIcon color="#ffffff" />
        <Text style={styles.label} maxFontSizeMultiplier={1.3}>
          Chest
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  target: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  lit: {
    borderColor: "#E4C6FF",
    backgroundColor: colors.purpleSoft,
  },
  hover: {
    backgroundColor: colors.purple,
  },
  label: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});
