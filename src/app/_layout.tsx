import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { LocationIntro } from "@/components/location/LocationIntro";
import { CollectFxProvider } from "@/context/CollectFxContext";
import { GemsProvider } from "@/context/GemsContext";
import { LocationProvider } from "@/context/LocationContext";
import { MapControlsProvider } from "@/context/MapControlsContext";
import { NotificationsProvider } from "@/context/NotificationsContext";
import { UnlockedGemsProvider } from "@/context/UnlockedGemsContext";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <LocationProvider>
        <GemsProvider>
          <UnlockedGemsProvider>
            <MapControlsProvider>
              <NotificationsProvider>
                <CollectFxProvider>
                  {/* A gem's post covers the tabs, so the footer is hidden until you
                      leave it, and going back returns you to wherever you opened it. */}
                  <Stack screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="(tabs)" />
                    <Stack.Screen name="gem/[id]" />
                    {/* No swipe back, which would skip the "Discard changes?" check. */}
                    <Stack.Screen name="edit/[id]" options={{ gestureEnabled: false }} />
                  </Stack>
                  <LocationIntro />
                </CollectFxProvider>
              </NotificationsProvider>
            </MapControlsProvider>
          </UnlockedGemsProvider>
        </GemsProvider>
      </LocationProvider>
    </GestureHandlerRootView>
  );
}
