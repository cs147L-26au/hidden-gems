import BottomSheet, { BottomSheetFlatList } from "@gorhom/bottom-sheet";
import { useMemo, useState } from "react";
import type { RefObject } from "react";
import type { SharedValue } from "react-native-reanimated";
import { StyleSheet, Switch, Text, View } from "react-native";
import { TouchableOpacity } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GemCard } from "@/components/gem/GemCard";
import { FilterPanel } from "@/components/map/FilterPanel";
import { NO_FILTERS, useMapControls } from "@/context/MapControlsContext";
import type { Coordinates, Gem } from "@/data/types";
import { distanceMeters } from "@/lib/distance";
import { colors, TAB_BAR_CONTENT_HEIGHT } from "@/theme/colors";

/** Header (title, filter button and switch) plus the first card, clear of the raised Add button. */
export const COLLAPSED_SHEET_HEIGHT = 228;
const HEADER_MAX_SCALE = 1.3;

interface GemFeedSheetProps {
  sheetRef?: RefObject<BottomSheet | null>;
  gems: Gem[];
  /** Before filtering, so every tag in use can be offered. */
  allGems: Gem[];
  userCoords: Coordinates | null;
  /** Gem picked via "Show on Map": listed first and highlighted as the preview. */
  previewGemId?: string | null;
  onSelectGem: (gem: Gem) => void;
  /** True while the slider is pulled up past its collapsed peek. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Live sheet position (0 = collapsed), for overlays that react mid-drag. */
  animatedIndex?: SharedValue<number>;
}

function FilterSwitch({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.filter}>
      <Text style={styles.filterText} maxFontSizeMultiplier={HEADER_MAX_SCALE}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        style={styles.switch}
        trackColor={{ true: colors.purple, false: "#CFCBDD" }}
        ios_backgroundColor="#CFCBDD"
        accessibilityLabel={label}
      />
    </View>
  );
}

/**
 * Draggable slider listing the same gems shown on the map, nearest or
 * newest first. Its header holds the map filters, so the map itself stays
 * clear.
 */
export function GemFeedSheet({
  sheetRef,
  gems,
  allGems,
  userCoords,
  previewGemId,
  onSelectGem,
  onExpandedChange,
  animatedIndex,
}: GemFeedSheetProps) {
  const insets = useSafeAreaInsets();
  const { showCollected, setShowCollected, filters, setFilters, sortOrder } = useMapControls();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterCount = filters.tags.length + (filters.radiusMiles === null ? 0 : 1);
  const snapPoints = useMemo(() => [COLLAPSED_SHEET_HEIGHT, "50%", "90%"], []);

  const rows = useMemo(() => {
    const withDistance = gems.map((gem) => ({
      gem,
      distance: userCoords ? distanceMeters(userCoords, gem.coords) : null,
    }));
    if (sortOrder === "recent") {
      withDistance.sort((a, b) => Date.parse(b.gem.createdAt) - Date.parse(a.gem.createdAt));
    } else if (userCoords) {
      withDistance.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
    }
    if (previewGemId) {
      const i = withDistance.findIndex((row) => row.gem.id === previewGemId);
      if (i > 0) withDistance.unshift(...withDistance.splice(i, 1));
    }
    return withDistance;
  }, [gems, userCoords, previewGemId, sortOrder]);

  return (
    <>
    <BottomSheet
      ref={sheetRef}
      index={0}
      snapPoints={snapPoints}
      animatedIndex={animatedIndex}
      // onAnimate fires as a snap starts, so the recenter button hides before
      // the sheet slides over it; onChange covers programmatic snaps.
      onAnimate={(_from, to) => onExpandedChange?.(to > 0)}
      onChange={(index) => onExpandedChange?.(index > 0)}
      backgroundStyle={styles.background}
      handleIndicatorStyle={styles.handle}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title} maxFontSizeMultiplier={HEADER_MAX_SCALE}>
            Nearby gems
          </Text>
          {/* Gesture-handler touchable, as in GemCard: the sheet cancels an RN Pressable. */}
          <TouchableOpacity
            style={[styles.filterButton, filterCount > 0 && styles.filterButtonActive]}
            onPress={() => setFiltersOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={filterCount > 0 ? `Filter and sort, ${filterCount} filters on` : "Filter and sort"}
          >
            <Text
              style={[styles.filterButtonText, filterCount > 0 && styles.filterButtonTextActive]}
              maxFontSizeMultiplier={HEADER_MAX_SCALE}
            >
              {filterCount > 0 ? `Filter & sort · ${filterCount}` : "Filter & sort"}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.filters}>
          <FilterSwitch label="Show collected gems" value={showCollected} onValueChange={setShowCollected} />
        </View>
      </View>
      <BottomSheetFlatList
        data={rows}
        keyExtractor={(row) => row.gem.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: TAB_BAR_CONTENT_HEIGHT + insets.bottom + 24 },
        ]}
        renderItem={({ item }) => (
          <GemCard
            gem={item.gem}
            distanceMeters={item.distance}
            onPress={onSelectGem}
            highlighted={item.gem.id === previewGemId}
          />
        )}
        ListEmptyComponent={
          filterCount > 0 ? (
            <View style={styles.emptyFiltered}>
              <Text style={styles.empty}>No gems match your filters.</Text>
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => setFilters(NO_FILTERS)}
                accessibilityRole="button"
              >
                <Text style={styles.filterButtonText}>Clear filters</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.empty}>
              Nothing left to find here. Turn on “Show collected gems” to see gems in your Chest.
            </Text>
          )
        }
      />
    </BottomSheet>
    <FilterPanel
      visible={filtersOpen}
      onClose={() => setFiltersOpen(false)}
      gems={allGems}
      hasLocation={!!userCoords}
    />
    </>
  );
}

const styles = StyleSheet.create({
  background: {
    backgroundColor: colors.cream,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  handle: {
    backgroundColor: "#CFC8BC",
    width: 44,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 10,
    gap: 6,
  },
  titleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: 12,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.ink,
  },
  filterButton: {
    alignSelf: "flex-start",
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.tagBg,
  },
  filterButtonActive: {
    backgroundColor: colors.purple,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.tagText,
  },
  filterButtonTextActive: {
    color: "#ffffff",
  },
  emptyFiltered: {
    gap: 12,
  },
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 8,
    rowGap: 6,
  },
  filter: {
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
    minHeight: 40,
    paddingLeft: 12,
    paddingRight: 2,
    borderRadius: 20,
    backgroundColor: "#ffffff",
  },
  filterText: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
  },
  switch: {
    transform: [{ scale: 0.8 }],
  },
  listContent: {
    paddingHorizontal: 16,
  },
  empty: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.inkMuted,
    paddingHorizontal: 4,
  },
});
