import { Pressable, StyleSheet, Text } from "react-native";

import { colors } from "@/theme/colors";

/** A tag that can be switched on and off, for choosing and filtering. */
export function TagToggle({
  tag,
  selected,
  onPress,
  disabled = false,
  tone = "dark",
}: {
  tag: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  /** "dark" for the Add a Gem steps, "light" for cream screens. */
  tone?: "dark" | "light";
}) {
  const light = tone === "light";
  return (
    <Pressable
      style={({ pressed }) => [
        styles.chip,
        light ? styles.chipLight : styles.chipDark,
        selected && styles.chipSelected,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`Tag ${tag}`}
      accessibilityState={{ selected, disabled }}
    >
      <Text style={[styles.text, light ? styles.textLight : styles.textDark, selected && styles.textSelected]}>
        #{tag}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
  },
  chipDark: {
    borderColor: "rgba(203,163,255,0.45)",
  },
  chipLight: {
    borderColor: "transparent",
    backgroundColor: colors.tagBg,
  },
  chipSelected: {
    borderColor: colors.purple,
    backgroundColor: colors.purple,
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.7,
  },
  text: {
    fontSize: 15,
    fontWeight: "600",
  },
  textDark: {
    color: "#E4D2FF",
  },
  textLight: {
    color: colors.tagText,
  },
  textSelected: {
    color: "#ffffff",
  },
});
