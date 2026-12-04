import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GemCard } from "@/components/gem/GemCard";
import { MapIcon } from "@/components/icons/NavIcons";
import { useAuth } from "@/context/AuthContext";
import { useGems } from "@/context/GemsContext";
import { useMapControls } from "@/context/MapControlsContext";
import { useUnlockedGems } from "@/context/UnlockedGemsContext";
import type { Gem } from "@/data/types";
import { useLocation } from "@/hooks/useLocation";
import { isGemCollected, isGemOwnedBy, isGemOwner } from "@/lib/gemAccess";
import { distanceMeters } from "@/lib/distance";
import { colors } from "@/theme/colors";

export default function ChestScreen() {
  const insets = useSafeAreaInsets();
  const { coords } = useLocation();
  const { session } = useAuth();
  const { unlockedIds } = useUnlockedGems();
  const { requestFocus } = useMapControls();
  const { gems, getGem } = useGems();

  const myGems = gems.filter((gem) => isGemOwnedBy(gem, session?.user.id));
  // Most recently collected first; the persisted Set keeps insertion order.
  const locallyCollected = Array.from(unlockedIds ?? [])
    .reverse()
    .map((id) => getGem(id))
    .filter(
      (gem): gem is Gem =>
        !!gem && gem.source !== "supabase" && !isGemOwner(gem)
    );
  const remotelyCollected = gems.filter(
    (gem) =>
      gem.source === "supabase" &&
      !isGemOwner(gem) &&
      isGemCollected(gem, () => false)
  );
  const collected = [...remotelyCollected, ...locallyCollected];

  const openGem = (gem: Gem) => router.push(`/gem/${gem.id}`);
  const showOnMap = (gem: Gem) => {
    requestFocus(gem.id);
    router.navigate("/");
  };

  const renderGem = (gem: Gem) => (
    <GemCard
      key={gem.id}
      gem={gem}
      distanceMeters={coords ? distanceMeters(coords, gem.coords) : null}
      onPress={openGem}
      footer={
        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [styles.action, styles.actionSecondary, pressed && styles.pressed]}
            onPress={() => openGem(gem)}
            accessibilityRole="button"
            accessibilityLabel={`Open ${gem.title}`}
          >
            <Text style={styles.actionSecondaryText} maxFontSizeMultiplier={1.6}>
              Open
            </Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.action, styles.actionPrimary, pressed && styles.pressed]}
            onPress={() => showOnMap(gem)}
            accessibilityRole="button"
            accessibilityLabel={`Show ${gem.title} on map`}
          >
            <MapIcon color="#ffffff" size={18} />
            <Text style={styles.actionPrimaryText} maxFontSizeMultiplier={1.6}>
              Show on Map
            </Text>
          </Pressable>
        </View>
      }
    />
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
    >
      <Text style={styles.heading} accessibilityRole="header">
        Chest
      </Text>
      <Text style={styles.subheading}>Gems you've posted and gems you've collected.</Text>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          My Gems
        </Text>
        <Text style={styles.sectionCount}>{myGems.length}</Text>
      </View>
      {myGems.length > 0 ? (
        myGems.map(renderGem)
      ) : (
        <Text style={styles.empty}>You haven't posted a gem yet.</Text>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Collected
        </Text>
        <Text style={styles.sectionCount}>{collected.length}</Text>
      </View>
      {collected.length > 0 ? (
        collected.map(renderGem)
      ) : (
        <Text style={styles.empty}>
          Nothing collected yet. Get close to a gem on the map and tap Collect.
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.ink,
  },
  subheading: {
    marginTop: 4,
    fontSize: 15,
    lineHeight: 20,
    color: colors.inkMuted,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.ink,
  },
  sectionCount: {
    minWidth: 26,
    textAlign: "center",
    overflow: "hidden",
    borderRadius: 13,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 14,
    fontWeight: "700",
    color: colors.tagText,
    backgroundColor: colors.tagBg,
  },
  empty: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.inkMuted,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  action: {
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 22,
  },
  actionSecondary: {
    backgroundColor: colors.tagBg,
  },
  actionPrimary: {
    backgroundColor: colors.purple,
  },
  actionSecondaryText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.tagText,
  },
  actionPrimaryText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
  },
  pressed: {
    opacity: 0.8,
  },
});
