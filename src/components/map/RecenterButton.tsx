import { Pressable, StyleSheet } from "react-native";

import { RecenterIcon } from "@/components/icons/NavIcons";

interface RecenterButtonProps {
  onPress: () => void;
  bottomOffset?: number;
}

export function RecenterButton({ onPress, bottomOffset = 0 }: RecenterButtonProps) {
  return (
    <Pressable
      style={[styles.button, { bottom: 24 + bottomOffset }]}
      onPress={onPress}
      hitSlop={8}
    >
      <RecenterIcon />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
});
