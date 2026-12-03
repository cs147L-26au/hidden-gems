import { StyleSheet, Text, View } from "react-native";

import { MicIcon } from "@/components/gem/AudioIcons";
import type { VoiceMemoPlayerProps } from "@/components/gem/NativeAudioPlayback";
import { HAS_AUDIO } from "@/lib/nativeFeatures";

// Loaded only when supported; see nativeFeatures.
const NativePlayer = HAS_AUDIO
  ? (require("./NativeAudioPlayback") as typeof import("./NativeAudioPlayback")).NativeVoiceMemoPlayer
  : null;

/** The memo player, or a note when this version of the app can't play audio. */
export function VoiceMemoPlayer(props: VoiceMemoPlayerProps) {
  if (NativePlayer) return <NativePlayer key={props.uri} {...props} />;
  return (
    <View style={styles.unavailable}>
      <MicIcon color="#A9A5C9" />
      <Text style={styles.text}>Update the app to play this voice memo.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  unavailable: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 18,
    backgroundColor: "#26243A",
  },
  text: {
    flexShrink: 1,
    color: "#A9A5C9",
    fontSize: 15,
  },
});
