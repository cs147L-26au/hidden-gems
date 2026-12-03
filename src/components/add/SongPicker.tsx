import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ADD_BG, DarkTextInput, SecondaryButton } from "@/components/add/AddFlowChrome";
import { SongArtwork } from "@/components/gem/SongCard";
import type { Song } from "@/data/types";
import { searchSongs } from "@/lib/itunes";

/** Waits for a pause in typing, so each letter doesn't use up a search. */
const SEARCH_DELAY_MS = 450;

type SearchState =
  | { status: "idle" | "searching" }
  | { status: "done"; songs: Song[] }
  | { status: "error"; message: string };

interface SongPickerProps {
  visible: boolean;
  onSelect: (song: Song) => void;
  onClose: () => void;
}

/** Full-screen search of the iTunes catalog. */
export function SongPicker({ visible, onSelect, onClose }: SongPickerProps) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState<SearchState>({ status: "idle" });

  const term = query.trim();

  useEffect(() => {
    if (!visible || !term) {
      setSearch({ status: "idle" });
      return;
    }
    setSearch({ status: "searching" });
    // Cancels a search that's out of date, so old results never replace new ones.
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchSongs(term, controller.signal)
        .then((songs) => {
          if (!controller.signal.aborted) setSearch({ status: "done", songs });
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
  }, [visible, term, attempt]);

  const songs = search.status === "done" ? search.songs : [];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: Platform.OS === "ios" ? 16 : insets.top + 8 }]}>
        <View style={styles.header}>
          <Text style={styles.heading} accessibilityRole="header">
            Add a song
          </Text>
          <SecondaryButton label="Cancel" onPress={onClose} />
        </View>
        <View style={styles.searchRow}>
          <DarkTextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Song or artist"
            autoFocus
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
            accessibilityLabel="Search for a song"
          />
        </View>
        <FlatList
          data={songs}
          keyExtractor={(song) => song.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              onPress={() => onSelect(item)}
              accessibilityRole="button"
              accessibilityLabel={`${item.title} by ${item.artist}`}
            >
              <SongArtwork song={item} />
              <View style={styles.rowText}>
                <Text style={styles.title} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.artist} numberOfLines={1}>
                  {item.artist}
                </Text>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              {search.status === "searching" && <ActivityIndicator color="#CBA3FF" />}
              {search.status === "idle" && <Text style={styles.message}>Search Apple&apos;s music catalog.</Text>}
              {search.status === "done" && <Text style={styles.message}>No songs found.</Text>}
              {search.status === "error" && (
                <>
                  <Text style={styles.message}>{search.message}</Text>
                  <SecondaryButton label="Try again" onPress={() => setAttempt((n) => n + 1)} />
                </>
              )}
            </View>
          }
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: ADD_BG,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
  },
  heading: {
    flexShrink: 1,
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "800",
  },
  searchRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  list: {
    paddingHorizontal: 16,
    gap: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 8,
    borderRadius: 14,
  },
  rowPressed: {
    backgroundColor: "#26243A",
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  artist: {
    color: "#A9A5C9",
    fontSize: 14,
  },
  empty: {
    alignItems: "center",
    gap: 14,
    paddingTop: 32,
  },
  message: {
    color: "#A9A5C9",
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
  },
});
