import { Alert, Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";

import { MusicIcon, PlayIcon } from "@/components/gem/AudioIcons";
import { GEM_PURPLE } from "@/components/icons/GemStateIcon";
import type { Song } from "@/data/types";
import { comingSoon } from "@/lib/comingSoon";
import { HAS_AUDIO } from "@/lib/nativeFeatures";

// Loaded only when supported; see nativeFeatures.
const PreviewButton = HAS_AUDIO
  ? (require("./NativeAudioPlayback") as typeof import("./NativeAudioPlayback")).NativeSongPreviewButton
  : null;

export function SongArtwork({ song }: { song: Song }) {
  return song.artworkUrl ? (
    <Image source={{ uri: song.artworkUrl }} style={styles.artwork} />
  ) : (
    <View style={[styles.artwork, styles.noArtwork]}>
      <MusicIcon color="#A9A5C9" />
    </View>
  );
}

/**
 * A gem's song: artwork, title, artist, a link to Apple Music and a play button
 * for the 30-second preview. Builds that can't play audio say "coming soon".
 */
export function SongCard({ song, disabled = false }: { song: Song; disabled?: boolean }) {
  const open = () => {
    Linking.openURL(song.storeUrl).catch(() => Alert.alert("Couldn't open Apple Music"));
  };

  return (
    <View style={styles.card}>
      <SongArtwork song={song} />
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {song.title}
        </Text>
        <Text style={styles.artist} numberOfLines={1}>
          {song.artist}
        </Text>
        <Pressable
          onPress={open}
          disabled={disabled}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          hitSlop={{ top: 6, bottom: 10, right: 12 }}
          accessibilityRole="link"
          accessibilityLabel={`Open ${song.title} in Apple Music`}
        >
          <Text style={styles.linkText}>Open in Apple Music</Text>
        </Pressable>
      </View>
      {song.previewUrl &&
        (PreviewButton ? (
          <PreviewButton key={song.previewUrl} previewUrl={song.previewUrl} />
        ) : (
          <Pressable
            style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}
            onPress={() => comingSoon("Song previews")}
            accessibilityRole="button"
            accessibilityLabel="Play song preview"
          >
            <PlayIcon />
          </Pressable>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 18,
    backgroundColor: "#26243A",
    borderWidth: 1,
    borderColor: "rgba(203,163,255,0.3)",
  },
  artwork: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: "#3A374C",
  },
  noArtwork: {
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  artist: {
    color: "#C9C6DA",
    fontSize: 14,
  },
  link: {
    alignSelf: "flex-start",
    paddingTop: 4,
  },
  pressed: {
    opacity: 0.7,
  },
  // Looks like the real preview button in NativeAudioPlayback.
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: GEM_PURPLE,
  },
  linkText: {
    color: "#E4D2FF",
    fontSize: 13,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
});
