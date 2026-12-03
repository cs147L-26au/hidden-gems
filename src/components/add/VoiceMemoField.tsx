import { StyleSheet, View } from "react-native";

import { SecondaryButton } from "@/components/add/AddFlowChrome";
import type { VoiceMemoFieldProps } from "@/components/add/NativeVoiceMemoField";
import { MicIcon } from "@/components/gem/AudioIcons";
import { VoiceMemoPlayer } from "@/components/gem/VoiceMemoPlayer";
import { comingSoon } from "@/lib/comingSoon";
import { HAS_AUDIO } from "@/lib/nativeFeatures";

// Loaded only when supported; see nativeFeatures.
const NativeField = HAS_AUDIO
  ? (require("./NativeVoiceMemoField") as typeof import("./NativeVoiceMemoField")).NativeVoiceMemoField
  : null;

/** The memo recorder, or a "coming soon" button when this version of the app can't record audio. */
export function VoiceMemoField(props: VoiceMemoFieldProps) {
  if (NativeField) return <NativeField {...props} />;
  // A memo recorded in a newer build can still be removed here.
  if (props.memo) {
    return (
      <View style={styles.stack}>
        <VoiceMemoPlayer uri={props.memo.uri} durationSec={props.memo.durationSec} />
        <SecondaryButton label="Remove voice memo" onPress={() => props.onChange(null)} />
      </View>
    );
  }
  return (
    <SecondaryButton label="Record voice memo" icon={<MicIcon />} onPress={() => comingSoon("Voice memos")} />
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 10,
  },
});
