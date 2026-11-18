import { Pressable, StyleSheet, Text, View } from "react-native";

import { MoreIcon } from "@/components/icons/NavIcons";

const MENU_ITEMS = [
  { key: "edit", label: "Edit post", destructive: false },
  { key: "delete", label: "Delete post", destructive: true },
] as const;

/** Three-dot trigger, shown only on the active user's own posts. */
export function OwnerMenuButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.trigger, pressed && styles.triggerPressed]}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Post options"
    >
      <MoreIcon />
    </Pressable>
  );
}

/**
 * The owner's post menu, rendered as an in-screen overlay rather than an
 * RN <Modal>: the gem screen is already a native full-screen modal and
 * iOS won't present a second one on top of it. Edit and delete aren't
 * built for this checkpoint, so both are disabled with "Coming soon".
 */
export function OwnerMenuOverlay({ top, onClose }: { top: number; onClose: () => void }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable
        style={[StyleSheet.absoluteFill, styles.backdrop]}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close post options"
      />
      <View style={[styles.menu, { top }]} accessibilityRole="menu">
        {MENU_ITEMS.map((item, index) => (
          <View
            key={item.key}
            style={[styles.item, index > 0 && styles.itemDivider]}
            accessibilityRole="menuitem"
            accessibilityState={{ disabled: true }}
            accessibilityLabel={`${item.label}, coming soon`}
          >
            <Text style={[styles.itemLabel, item.destructive && styles.itemDestructive]}>
              {item.label}
            </Text>
            <View style={styles.soonPill}>
              <Text style={styles.soonText}>Coming soon</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  triggerPressed: {
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  backdrop: {
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  menu: {
    position: "absolute",
    right: 16,
    left: 72,
    maxWidth: 320,
    marginLeft: "auto",
    backgroundColor: "#2A2750",
    borderRadius: 16,
    paddingVertical: 4,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  itemDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.15)",
  },
  itemLabel: {
    flexShrink: 1,
    fontSize: 17,
    fontWeight: "600",
    color: "rgba(255,255,255,0.6)",
  },
  itemDestructive: {
    color: "rgba(255,140,140,0.7)",
  },
  soonPill: {
    marginLeft: "auto",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: "rgba(166,77,255,0.35)",
  },
  soonText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#EFE3FF",
  },
});
