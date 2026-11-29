import { Pressable, StyleSheet, Text, View } from "react-native";

import { MoreIcon } from "@/components/icons/NavIcons";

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

interface OwnerMenuOverlayProps {
  top: number;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** The owner's post menu, drawn over the gem screen. Choosing an item closes it. */
export function OwnerMenuOverlay({ top, onClose, onEdit, onDelete }: OwnerMenuOverlayProps) {
  const items = [
    { label: "Edit post", destructive: false, onPress: onEdit },
    { label: "Delete post", destructive: true, onPress: onDelete },
  ];

  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable
        style={[StyleSheet.absoluteFill, styles.backdrop]}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close post options"
      />
      <View style={[styles.menu, { top }]} accessibilityRole="menu">
        {items.map((item, index) => (
          <Pressable
            key={item.label}
            style={({ pressed }) => [
              styles.item,
              index > 0 && styles.itemDivider,
              pressed && styles.itemPressed,
            ]}
            onPress={() => {
              onClose();
              item.onPress();
            }}
            accessibilityRole="menuitem"
          >
            <Text style={[styles.itemLabel, item.destructive && styles.itemDestructive]}>{item.label}</Text>
          </Pressable>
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
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  itemDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.15)",
  },
  itemPressed: {
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  itemLabel: {
    flexShrink: 1,
    fontSize: 17,
    fontWeight: "600",
    color: "#ffffff",
  },
  itemDestructive: {
    color: "#FF9C9C",
  },
});
