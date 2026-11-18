import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/theme/colors";

interface TagChipsProps {
  tags: string[];
  /** "dark" for the gem detail screen, "light" for feed cards. */
  tone?: "dark" | "light";
  compact?: boolean;
  maxFontSizeMultiplier?: number;
}

/** Tag chips shared by the feed and both uncollected/collected detail states. Wraps instead of clipping. */
export function TagChips({
  tags,
  tone = "dark",
  compact = false,
  maxFontSizeMultiplier,
}: TagChipsProps) {
  if (tags.length === 0) return null;

  return (
    <View style={styles.row} accessibilityLabel={`Tags: ${tags.slice(0, 3).join(", ")}`}>
      {tags.slice(0, 3).map((tag) => (
        <View
          key={tag}
          style={[
            styles.chip,
            tone === "dark" ? styles.chipDark : styles.chipLight,
            compact && styles.chipCompact,
          ]}
        >
          <Text
            maxFontSizeMultiplier={maxFontSizeMultiplier}
            style={[
              styles.text,
              tone === "dark" ? styles.textDark : styles.textLight,
              compact && styles.textCompact,
            ]}
          >
            #{tag}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipDark: {
    backgroundColor: "rgba(203,163,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(203,163,255,0.45)",
  },
  chipLight: {
    backgroundColor: colors.tagBg,
  },
  chipCompact: {
    paddingHorizontal: 9,
    paddingVertical: 3,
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
  textCompact: {
    fontSize: 12,
  },
});
