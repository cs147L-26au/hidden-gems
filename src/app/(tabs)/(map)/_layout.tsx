import { Stack } from "expo-router";

/**
 * The Map tab is a stack: the map stays mounted underneath (camera and
 * all) while a gem's details are pushed on top. Being inside the tab
 * keeps the docked nav — and the Chest drop target — visible.
 */
export default function MapStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="gem/[id]" />
      {/* No swipe back, which would skip the "Discard changes?" check. */}
      <Stack.Screen name="edit/[id]" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
