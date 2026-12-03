import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { formatClock, PauseIcon, PlayIcon } from "@/components/gem/AudioIcons";
import { GEM_PURPLE } from "@/components/icons/GemStateIcon";
import { pauseActiveAudio, setActiveAudio } from "@/lib/activeAudio";

/*
 * Importing this file needs expo-audio. Screens should use VoiceMemoPlayer and
 * SongCard, which load it only when this build can play audio.
 */

/** A player for one clip that rewinds when done and stops when its screen is left. */
function useClip(uri: string) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  const pause = useCallback(() => player.pause(), [player]);

  useEffect(() => {
    // Rewind when it finishes so the next tap plays from the start.
    if (status.didJustFinish) {
      player.pause();
      void player.seekTo(0);
    }
  }, [status.didJustFinish, player]);

  // Screens stay mounted under the next one, so stop playback on the way out.
  useFocusEffect(
    useCallback(
      () => () => {
        try {
          player.pause();
        } catch {
          // Already released because the screen closed.
        }
      },
      [player]
    )
  );

  const toggle = async () => {
    if (status.playing) {
      pauseActiveAudio();
      player.pause();
      return;
    }
    // Recording leaves the session in record mode (quiet speaker on iOS); play out loud.
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    setActiveAudio(pause);
    player.play();
  };

  return { status, toggle: () => void toggle() };
}

function PlayButton({ playing, onPress, label }: { playing: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${playing ? "Pause" : "Play"} ${label}`}
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
    </Pressable>
  );
}

export function NativeSongPreviewButton({ previewUrl }: { previewUrl: string }) {
  const { status, toggle } = useClip(previewUrl);
  return <PlayButton playing={status.playing} onPress={toggle} label="song preview" />;
}

export interface VoiceMemoPlayerProps {
  uri: string;
  /** Shown before the player has read the file's own duration. */
  durationSec?: number;
}

/** Play/pause row with a progress track; dark styling to sit on the gem screen. */
export function NativeVoiceMemoPlayer({ uri, durationSec = 0 }: VoiceMemoPlayerProps) {
  const { status, toggle } = useClip(uri);
  const duration = status.duration > 0 ? status.duration : durationSec;
  const progress = duration > 0 ? Math.min(1, status.currentTime / duration) : 0;

  return (
    <View style={styles.row}>
      <PlayButton playing={status.playing} onPress={toggle} label="voice memo" />
      <View style={styles.body}>
        <Text style={styles.label}>Voice memo</Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
      </View>
      <Text style={styles.time}>
        {formatClock(status.playing || status.currentTime > 0 ? status.currentTime : duration)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 18,
    backgroundColor: "#26243A",
    borderWidth: 1,
    borderColor: "rgba(203,163,255,0.3)",
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: GEM_PURPLE,
  },
  pressed: {
    opacity: 0.85,
  },
  body: {
    flex: 1,
    gap: 8,
  },
  label: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.15)",
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: "#E4D2FF",
  },
  time: {
    color: "#A9A5C9",
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },
});
