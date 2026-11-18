import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { GemDetailScreen } from "@/components/gem/GemDetailScreen";
import { useUnlockedGems } from "@/context/UnlockedGemsContext";
import { SEED_GEMS } from "@/data/seedGems";
import { useLocation } from "@/hooks/useLocation";
import { isOwnGem } from "@/lib/currentUser";

export default function GemDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const gem = SEED_GEMS.find((candidate) => candidate.id === id);
  const { status, coords } = useLocation();
  const { unlockedIds, isUnlocked, unlock } = useUnlockedGems();

  if (!gem) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>Gem not found.</Text>
      </View>
    );
  }

  const isOwner = isOwnGem(gem);

  // Owners never wait on collected state; everyone else needs it to know
  // whether to show the blurred or clear photo.
  if (!isOwner && !unlockedIds) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#ffffff" />
      </View>
    );
  }

  const collected = !isOwner && isUnlocked(gem.id);

  return (
    <GemDetailScreen
      key={gem.id}
      gem={gem}
      isOwner={isOwner}
      collected={collected}
      locationStatus={status}
      userCoords={coords}
      onCollect={() => unlock(gem.id)}
      // Pops back to the Map underneath (camera and all), even when the gem
      // was opened from the Chest.
      onReturnToMap={() => router.dismissTo("/")}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#17161F",
  },
  message: {
    color: "#ffffff",
    fontSize: 17,
  },
});
