import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Linking, StyleSheet, Text, View } from "react-native";

import { SecondaryButton } from "@/components/add/AddFlowChrome";
import { formatClock, MicIcon } from "@/components/gem/AudioIcons";
import { VoiceMemoPlayer } from "@/components/gem/VoiceMemoPlayer";
import type { VoiceMemo } from "@/data/types";
import { pauseActiveAudio } from "@/lib/activeAudio";

const MAX_SECONDS = 60;

export interface VoiceMemoFieldProps {
  memo: VoiceMemo | null;
  onChange: (memo: VoiceMemo | null) => void;
  /** True from the tap on Record until the memo is saved. */
  onBusyChange: (busy: boolean) => void;
}

/**
 * Record → stop → listen back, with the option to remove it and start over.
 * Screens should use VoiceMemoField: importing this file needs expo-audio.
 */
export function NativeVoiceMemoField({ memo, onChange, onBusyChange }: VoiceMemoFieldProps) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const { durationMillis } = useAudioRecorderState(recorder, 250);
  const [phase, setPhase] = useState<"idle" | "starting" | "recording" | "saving">("idle");
  const focusedRef = useRef(false);
  const phaseRef = useRef(phase);

  const changePhase = useCallback(
    (next: typeof phase) => {
      phaseRef.current = next;
      setPhase(next);
      onBusyChange(next !== "idle");
    },
    [onBusyChange]
  );

  const stop = useCallback(async () => {
    if (phaseRef.current !== "recording") return;
    changePhase("saving");
    try {
      const durationSec = recorder.currentTime;
      await recorder.stop();
      if (recorder.uri) onChange({ uri: recorder.uri, durationSec });
      else if (focusedRef.current) Alert.alert("Couldn't save the recording", "Please try again.");
    } catch {
      // If the screen closed, the recorder is already released.
      if (focusedRef.current) Alert.alert("Couldn't save the recording", "Please try again.");
    } finally {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      changePhase("idle");
    }
  }, [recorder, onChange, changePhase]);

  const start = async () => {
    if (phaseRef.current !== "idle") return;
    changePhase("starting");
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        changePhase("idle");
        Alert.alert("Microphone is off", "Turn on microphone access in Settings to record a voice memo.", [
          { text: "Not now", style: "cancel" },
          { text: "Open Settings", onPress: () => void Linking.openSettings() },
        ]);
        return;
      }
      // A song preview still playing would end up in the recording.
      pauseActiveAudio();
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      if (!focusedRef.current) {
        // They left while we were getting ready; never record off screen.
        await recorder.stop().catch(() => {});
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
        changePhase("idle");
        return;
      }
      recorder.record();
      changePhase("recording");
    } catch {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      changePhase("idle");
      if (focusedRef.current) Alert.alert("Couldn't start recording", "Please try again.");
    }
  };

  // Stop (and keep what was said) when the user leaves the screen or the tab.
  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      return () => {
        focusedRef.current = false;
        void stop();
      };
    }, [stop])
  );

  useEffect(() => {
    if (phase === "recording" && durationMillis >= MAX_SECONDS * 1000) void stop();
  }, [phase, durationMillis, stop]);

  if (memo) {
    return (
      <View style={styles.stack}>
        <VoiceMemoPlayer uri={memo.uri} durationSec={memo.durationSec} />
        <SecondaryButton label="Remove voice memo" onPress={() => onChange(null)} />
      </View>
    );
  }

  if (phase === "recording" || phase === "saving") {
    return (
      <View style={styles.stack}>
        <View style={styles.recording}>
          <View style={styles.dot} />
          <Text style={styles.recordingText}>{phase === "saving" ? "Saving…" : "Recording"}</Text>
          <Text style={styles.time}>
            {formatClock(durationMillis / 1000)} / {formatClock(MAX_SECONDS)}
          </Text>
        </View>
        <SecondaryButton label="Stop recording" onPress={() => void stop()} disabled={phase === "saving"} />
      </View>
    );
  }

  return (
    <SecondaryButton
      label="Record voice memo"
      icon={<MicIcon />}
      onPress={() => void start()}
      disabled={phase === "starting"}
    />
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 10,
  },
  recording: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 56,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: "#26243A",
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#FF6B7A",
  },
  recordingText: {
    flex: 1,
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  time: {
    color: "#C9C6DA",
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },
});
