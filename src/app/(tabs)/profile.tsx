import { router } from "expo-router";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TagChips } from "@/components/gem/TagChips";
import { GemStateIcon } from "@/components/icons/GemStateIcon";
import { useGems } from "@/context/GemsContext";
import { useUnlockedGems } from "@/context/UnlockedGemsContext";
import { CURRENT_USER, isOwnReply } from "@/lib/currentUser";
import { isGemCollected, isGemOwner } from "@/lib/gemAccess";
import { colors } from "@/theme/colors";

const TOP_TAG_COUNT = 3;

/** The tags used most across these lists, most common first. */
function topTags(tagLists: string[][]): string[] {
  const counts = new Map<string, number>();
  for (const tag of tagLists.flat()) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return Array.from(counts.keys())
    .sort((a, b) => counts.get(b)! - counts.get(a)!)
    .slice(0, TOP_TAG_COUNT);
}

function Stat({ value, label, onPress }: { value: number; label: string; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.stat, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}`}
    >
      <Text style={styles.statValue} maxFontSizeMultiplier={1.4}>
        {value}
      </Text>
      <Text style={styles.statLabel} maxFontSizeMultiplier={1.4}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { gems } = useGems();
  const { isUnlocked } = useUnlockedGems();

  const myGems = gems.filter(isGemOwner);
  const collectedCount = gems.filter((gem) => !isGemOwner(gem) && isGemCollected(gem, isUnlocked)).length;
  const replyCount = myGems.reduce(
    (total, gem) => total + gem.replies.filter((reply) => !isOwnReply(reply)).length,
    0
  );
  const tags = topTags(myGems.map((gem) => gem.tags));

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <Image source={{ uri: CURRENT_USER.avatarUrl }} style={styles.avatar} accessibilityLabel="Your avatar" />
        <Text style={styles.name} accessibilityRole="header">
          {CURRENT_USER.name}
        </Text>
        <View style={styles.stats}>
          <Stat value={myGems.length} label="Posted" onPress={() => router.navigate("/chest")} />
          <Stat value={collectedCount} label="Collected" onPress={() => router.navigate("/chest")} />
          <Stat value={replyCount} label="Replies" onPress={() => router.navigate("/notifications")} />
        </View>
      </View>

      <View style={styles.sections}>
        {tags.length > 0 && (
          <>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Your tags
            </Text>
            <TagChips tags={tags} tone="light" />
          </>
        )}

        <Text style={styles.sectionTitle} accessibilityRole="header">
          Your gems
        </Text>
        {myGems.length === 0 ? (
          <>
            <Text style={styles.empty}>You haven&apos;t posted a gem yet.</Text>
            <Pressable
              style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
              onPress={() => router.navigate("/add")}
              accessibilityRole="button"
            >
              <Text style={styles.addButtonText}>Add a gem</Text>
            </Pressable>
          </>
        ) : (
          <View style={styles.grid}>
            {myGems.map((gem) => (
              <Pressable
                key={gem.id}
                style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
                onPress={() => router.push(`/gem/${gem.id}`)}
                accessibilityRole="button"
                accessibilityLabel={gem.title}
              >
                {gem.photoUrl ? (
                  <Image source={{ uri: gem.photoUrl }} style={styles.tileImage} />
                ) : (
                  <View style={[styles.tileImage, styles.tileNoPhoto]}>
                    <GemStateIcon gem={gem} collected={false} size={48} />
                  </View>
                )}
                <Text style={styles.tileTitle} numberOfLines={2}>
                  {gem.title}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  content: {
    paddingBottom: 40,
  },
  header: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 20,
    backgroundColor: colors.navy,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: colors.purple,
    backgroundColor: colors.navyRaised,
  },
  name: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "800",
  },
  stats: {
    flexDirection: "row",
    alignSelf: "stretch",
    gap: 10,
    marginTop: 6,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    minHeight: 64,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: colors.navyRaised,
  },
  statValue: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "800",
  },
  statLabel: {
    color: colors.lavender,
    fontSize: 13,
    fontWeight: "600",
  },
  sections: {
    paddingHorizontal: 16,
  },
  sectionTitle: {
    marginTop: 24,
    marginBottom: 12,
    fontSize: 20,
    fontWeight: "800",
    color: colors.ink,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  tile: {
    width: "48.5%",
    padding: 6,
    paddingBottom: 10,
    gap: 8,
    borderRadius: 18,
    backgroundColor: colors.card,
    shadowColor: "#2A1F4D",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  tileImage: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 14,
  },
  tileNoPhoto: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.tagBg,
  },
  tileTitle: {
    paddingHorizontal: 4,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "700",
    color: colors.ink,
  },
  empty: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.inkMuted,
  },
  addButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    marginTop: 12,
    borderRadius: 24,
    backgroundColor: colors.purple,
  },
  addButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.8,
  },
});
