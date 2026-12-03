import { useEffect, useRef, useState } from "react";
import type { ComponentRef } from "react";
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { PinIcon, SearchIcon } from "@/components/icons/NavIcons";
import type { Coordinates } from "@/data/types";
import { searchPlaces } from "@/lib/places";
import type { Place } from "@/lib/places";

/** Waits for a pause in typing before searching. */
const SEARCH_DELAY_MS = 400;
const MIN_LENGTH = 2;

type SearchState =
  | { status: "searching" }
  | { status: "done"; places: Place[] }
  | { status: "error"; message: string };

/** The map's search bar, with suggestions underneath as you type. */
export function PlaceSearch({
  getCenter,
  onSelect,
  maxFontSizeMultiplier,
}: {
  /** Where the map is now, so nearby places are suggested first. */
  getCenter: () => Coordinates;
  onSelect: (place: Place) => void;
  maxFontSizeMultiplier?: number;
}) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [search, setSearch] = useState<SearchState>({ status: "searching" });
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  // Read when a search runs; moving the map shouldn't start a new one.
  const getCenterRef = useRef(getCenter);
  getCenterRef.current = getCenter;

  const term = query.trim();
  const open = focused && term.length >= MIN_LENGTH;

  useEffect(() => {
    if (!open) return;
    setSearch({ status: "searching" });
    // Cancels a search that's out of date, so old results never replace new ones.
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchPlaces(term, getCenterRef.current(), controller.signal)
        .then((places) => {
          if (!controller.signal.aborted) setSearch({ status: "done", places });
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          // fetch rejects with a TypeError when there's no connection.
          const message =
            error instanceof Error && !(error instanceof TypeError)
              ? error.message
              : "Couldn't connect. Check your internet and try again.";
          setSearch({ status: "error", message });
        });
    }, SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, term]);

  const choose = (place: Place) => {
    setQuery(place.name);
    Keyboard.dismiss();
    inputRef.current?.blur();
    onSelect(place);
  };

  return (
    <View style={styles.card}>
      <View style={styles.bar}>
        <SearchIcon />
        <TextInput
          ref={inputRef}
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={() => {
            if (open && search.status === "done" && search.places[0]) choose(search.places[0]);
          }}
          placeholder="Search here..."
          placeholderTextColor="#6E6A85"
          returnKeyType="search"
          autoCorrect={false}
          maxFontSizeMultiplier={maxFontSizeMultiplier}
          accessibilityLabel="Search for a place"
        />
        {query.length > 0 && (
          <Pressable
            style={styles.clear}
            onPress={() => setQuery("")}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <Text style={styles.clearText} maxFontSizeMultiplier={maxFontSizeMultiplier}>
              ✕
            </Text>
          </Pressable>
        )}
      </View>

      {open && (
        <View style={styles.results}>
          {search.status === "searching" && <ActivityIndicator style={styles.message} color="#A64DFF" />}
          {search.status === "error" && <Text style={[styles.message, styles.detail]}>{search.message}</Text>}
          {search.status === "done" && search.places.length === 0 && (
            <Text style={[styles.message, styles.detail]}>No places found.</Text>
          )}
          {search.status === "done" &&
            search.places.map((place) => (
              <Pressable
                key={place.id}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                onPress={() => choose(place)}
                accessibilityRole="button"
                accessibilityLabel={`${place.name}, ${place.detail}`}
              >
                <PinIcon color="#6E6A85" size={18} />
                <View style={styles.rowText}>
                  <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={maxFontSizeMultiplier}>
                    {place.name}
                  </Text>
                  {place.detail.length > 0 && (
                    <Text style={styles.detail} numberOfLines={1} maxFontSizeMultiplier={maxFontSizeMultiplier}>
                      {place.detail}
                    </Text>
                  )}
                </View>
              </Pressable>
            ))}
          {/* Required when showing OpenStreetMap data. */}
          <Text style={styles.credit}>© OpenStreetMap</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 14,
    paddingRight: 4,
  },
  input: {
    flex: 1,
    minHeight: 46,
    paddingVertical: 10,
    fontSize: 16,
    color: "#1A1830",
  },
  clear: {
    width: 40,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  clearText: {
    color: "#6E6A85",
    fontSize: 16,
  },
  results: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#DDD9E8",
    paddingVertical: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  rowPressed: {
    backgroundColor: "#F2EEFA",
  },
  rowText: {
    flex: 1,
  },
  name: {
    color: "#1A1830",
    fontSize: 15,
    fontWeight: "700",
  },
  detail: {
    color: "#6E6A85",
    fontSize: 13,
  },
  message: {
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  credit: {
    alignSelf: "flex-end",
    paddingHorizontal: 14,
    color: "#9A96AE",
    fontSize: 11,
  },
});
