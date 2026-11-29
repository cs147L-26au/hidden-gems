import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { addStyles, PrimaryButton, SecondaryButton } from "@/components/add/AddFlowChrome";
import { GemStateIcon } from "@/components/icons/GemStateIcon";
import { useAddGemDraft } from "@/context/AddGemDraftContext";
import { useGems } from "@/context/GemsContext";
import { useMapControls } from "@/context/MapControlsContext";

export default function GemPublishedScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getGem } = useGems();
  const { reset } = useAddGemDraft();
  const { requestFocus } = useMapControls();
  const gem = getGem(id);

  // Clear the draft here rather than on review, which would flash empty on its way out.
  useEffect(() => reset(), [reset]);

  const showOnMap = () => {
    requestFocus(id);
    // Leave the Add tab on step 1 for next time.
    router.dismissTo("/add");
    router.navigate("/");
  };

  return (
    <View style={[addStyles.screen, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {gem && <GemStateIcon gem={gem} collected={false} size={96} />}
        <Text style={styles.heading} accessibilityRole="header">
          {gem ? "Your gem is hidden!" : "This gem was deleted"}
        </Text>
        {gem && <Text style={styles.title}>{gem.title}</Text>}
        {gem && <Text style={styles.body}>You can find it on the map and in your Chest.</Text>}
      </ScrollView>
      <View style={styles.actions}>
        {gem && <PrimaryButton label="Show on Map" onPress={showOnMap} />}
        <SecondaryButton label="Add another gem" onPress={() => router.dismissTo("/add")} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 14,
  },
  heading: {
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "800",
    textAlign: "center",
  },
  title: {
    color: "#E4D2FF",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  body: {
    color: "#C9C6DA",
    fontSize: 16,
    lineHeight: 22,
    textAlign: "center",
  },
  actions: {
    padding: 16,
    gap: 12,
  },
});
