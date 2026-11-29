import { router, Stack, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { PrimaryButton } from "@/components/add/AddFlowChrome";
import { AddGemDraftProvider } from "@/context/AddGemDraftContext";
import { useGems } from "@/context/GemsContext";
import { isOwnGem } from "@/lib/currentUser";

/**
 * Edit a gem: the Add a Gem steps, filled in. It has its own draft, so a new
 * gem in progress on the Add tab is left alone.
 */
export default function EditStackLayout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getGem } = useGems();
  const gem = getGem(id);

  if (!gem || !isOwnGem(gem)) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>You can&apos;t edit this gem.</Text>
        <PrimaryButton label="Return to Map" onPress={() => router.dismissTo("/")} />
      </View>
    );
  }

  return (
    <AddGemDraftProvider key={id} editing={gem}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#17161F" } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="details" />
        <Stack.Screen name="review" />
      </Stack>
    </AddGemDraftProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    backgroundColor: "#17161F",
  },
  message: {
    color: "#ffffff",
    fontSize: 17,
  },
});
