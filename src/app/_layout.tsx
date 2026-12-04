import { Stack, useRouter, useSegments } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { LocationIntro } from "@/components/location/LocationIntro";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CollectFxProvider } from "@/context/CollectFxContext";
import { GemsProvider } from "@/context/GemsContext";
import { LocationProvider } from "@/context/LocationContext";
import { MapControlsProvider } from "@/context/MapControlsContext";
import { NotificationsProvider } from "@/context/NotificationsContext";
import { UnlockedGemsProvider } from "@/context/UnlockedGemsContext";

function AppNavigation() {
  const { session, profile, loading, profileLoading } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const authenticated =
    !!session &&
    !session.user.is_anonymous &&
    profile?.id === session.user.id;
  const resolvingAuth =
    loading || (!!session && !session.user.is_anonymous && profileLoading);
  const isAuthRoute = segments[0] === "auth";

  useEffect(() => {
    if (resolvingAuth) return;
    if (authenticated && isAuthRoute) router.replace("/");
    else if (!authenticated && !isAuthRoute) router.replace("/auth");
  }, [authenticated, resolvingAuth, router, segments]);

  if (resolvingAuth || (!authenticated && !isAuthRoute)) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#CBA3FF" size="large" />
      </View>
    );
  }

  if (!authenticated) {
    return (
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="auth" />
      </Stack>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="friends" />
        <Stack.Screen name="gem/[id]" />
        {/* No swipe back, which would skip the "Discard changes?" check. */}
        <Stack.Screen name="edit/[id]" options={{ gestureEnabled: false }} />
      </Stack>
      <LocationIntro />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <AuthProvider>
        <LocationProvider>
          <GemsProvider>
            <UnlockedGemsProvider>
              <MapControlsProvider>
                <NotificationsProvider>
                  <CollectFxProvider>
                    <AppNavigation />
                  </CollectFxProvider>
                </NotificationsProvider>
              </MapControlsProvider>
            </UnlockedGemsProvider>
          </GemsProvider>
        </LocationProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#17161F",
  },
});
