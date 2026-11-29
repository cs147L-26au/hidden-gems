import { Stack } from "expo-router";

import { AddGemDraftProvider } from "@/context/AddGemDraftContext";

/**
 * Add a Gem: location → details → review, then a "published" screen.
 * The draft lives above the stack so going back a step (or leaving the tab
 * and returning) keeps what's been entered.
 */
export default function AddStackLayout() {
  return (
    <AddGemDraftProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#17161F" } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="details" />
        <Stack.Screen name="review" />
        {/* No swipe back into a gem that's already posted. */}
        <Stack.Screen name="published" options={{ gestureEnabled: false, animation: "fade" }} />
      </Stack>
    </AddGemDraftProvider>
  );
}
