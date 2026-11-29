import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { LocationIntro } from "@/components/location/LocationIntro";
import { CollectFxProvider } from "@/context/CollectFxContext";
import { GemsProvider } from "@/context/GemsContext";
import { LocationProvider } from "@/context/LocationContext";
import { MapControlsProvider } from "@/context/MapControlsContext";
import { UnlockedGemsProvider } from "@/context/UnlockedGemsContext";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <LocationProvider>
        <GemsProvider>
          <UnlockedGemsProvider>
            <MapControlsProvider>
              <CollectFxProvider>
                {/* The gem screen lives inside (tabs) so the docked nav — and the
                    Chest drop target — stays visible while viewing a gem. */}
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="(tabs)" />
                </Stack>
                <LocationIntro />
              </CollectFxProvider>
            </MapControlsProvider>
          </UnlockedGemsProvider>
        </GemsProvider>
      </LocationProvider>
    </GestureHandlerRootView>
  );
}
