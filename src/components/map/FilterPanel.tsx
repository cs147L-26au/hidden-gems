import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TagToggle } from "@/components/gem/TagToggle";
import { NO_FILTERS, useMapControls } from "@/context/MapControlsContext";
import type { Gem } from "@/data/types";
import { colors } from "@/theme/colors";

const RADIUS_CHOICES: (number | null)[] = [null, 0.25, 0.5, 1, 5];

function Choice({
  label,
  selected,
  onPress,
  disabled = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={[styles.choice, selected && styles.choiceSelected, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
    >
      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

/** Sorting and filtering for the map and its slider. Changes apply as they're tapped. */
export function FilterPanel({
  visible,
  onClose,
  gems,
  hasLocation,
}: {
  visible: boolean;
  onClose: () => void;
  gems: Gem[];
  hasLocation: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { filters, setFilters, sortOrder, setSortOrder } = useMapControls();

  // Most used first; a chosen tag stays listed even if no gem has it any more.
  const counts = new Map<string, number>(filters.tags.map((tag) => [tag, 0]));
  gems.forEach((gem) => gem.tags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1)));
  const tags = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b));

  const toggleTag = (tag: string) =>
    setFilters({
      ...filters,
      tags: filters.tags.includes(tag) ? filters.tags.filter((other) => other !== tag) : [...filters.tags, tag],
    });

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: Platform.OS === "ios" ? 16 : insets.top + 8 }]}>
        <View style={styles.header}>
          <Text style={styles.heading} accessibilityRole="header">
            Filter & sort
          </Text>
          <Pressable
            style={styles.reset}
            onPress={() => {
              setFilters(NO_FILTERS);
              setSortOrder("distance");
            }}
            accessibilityRole="button"
          >
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Sort by
          </Text>
          <View style={styles.row}>
            <Choice label="Distance" selected={sortOrder === "distance"} onPress={() => setSortOrder("distance")} />
            <Choice label="Newest" selected={sortOrder === "recent"} onPress={() => setSortOrder("recent")} />
          </View>

          <Text style={styles.sectionTitle} accessibilityRole="header">
            Within
          </Text>
          <View style={styles.row}>
            {RADIUS_CHOICES.map((miles) => (
              <Choice
                key={miles ?? "any"}
                label={miles === null ? "Any distance" : `${miles} mi`}
                selected={filters.radiusMiles === miles}
                onPress={() => setFilters({ ...filters, radiusMiles: miles })}
                disabled={!hasLocation && miles !== null}
              />
            ))}
          </View>
          {!hasLocation && <Text style={styles.note}>Turn on location to use distance.</Text>}

          <Text style={styles.sectionTitle} accessibilityRole="header">
            Tags
          </Text>
          <View style={styles.row}>
            {tags.map((tag) => (
              <TagToggle
                key={tag}
                tag={tag}
                tone="light"
                selected={filters.tags.includes(tag)}
                onPress={() => toggleTag(tag)}
              />
            ))}
          </View>
          <Text style={styles.note}>
            {tags.length > 0 ? "Shows gems with any of the tags you pick." : "No gems have tags yet."}
          </Text>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable style={styles.done} onPress={onClose} accessibilityRole="button">
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  heading: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.ink,
  },
  reset: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  resetText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.tagText,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  sectionTitle: {
    marginTop: 20,
    marginBottom: 10,
    fontSize: 17,
    fontWeight: "800",
    color: colors.ink,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  choice: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: colors.card,
  },
  choiceSelected: {
    backgroundColor: colors.purple,
  },
  disabled: {
    opacity: 0.4,
  },
  choiceText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.ink,
  },
  choiceTextSelected: {
    color: "#ffffff",
  },
  note: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 19,
    color: colors.inkMuted,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  done: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
    borderRadius: 26,
    backgroundColor: colors.purple,
  },
  doneText: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "800",
  },
});
