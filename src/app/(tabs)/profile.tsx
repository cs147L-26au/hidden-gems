import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TagChips } from "@/components/gem/TagChips";
import { GemStateIcon } from "@/components/icons/GemStateIcon";
import { useAuth } from "@/context/AuthContext";
import { useGems } from "@/context/GemsContext";
import { useUnlockedGems } from "@/context/UnlockedGemsContext";
import { isOwnReply } from "@/lib/currentUser";
import { isGemCollected, isGemOwner } from "@/lib/gemAccess";
import { HAS_IMAGE_PICKER } from "@/lib/nativeFeatures";
import { pickPhoto } from "@/lib/pickPhoto";
import {
  createPublishingSupabaseClient,
  getProfileAvatarUrl,
  removeProfileAvatarFromSupabase,
  saveProfileForCurrentUser,
  uploadProfileAvatarToSupabase,
} from "@/lib/supabase";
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
  const { session, profile, refreshProfile } = useAuth();
  const [photoBusy, setPhotoBusy] = useState(false);

  const myGems = gems.filter(isGemOwner);
  const collectedCount = gems.filter((gem) => !isGemOwner(gem) && isGemCollected(gem, isUnlocked)).length;
  const replyCount = myGems.reduce(
    (total, gem) => total + gem.replies.filter(
      (reply) => !isOwnReply(reply, session?.user.id, profile?.username)
    ).length,
    0
  );
  const tags = topTags(myGems.map((gem) => gem.tags));
  const avatarUrl = getProfileAvatarUrl(profile?.avatar_path);

  const changeProfilePhoto = async () => {
    if (!HAS_IMAGE_PICKER) {
      Alert.alert("Photo selection unavailable", "Photo selection is not available in this app build.");
      return;
    }
    if (!session || !profile || profile.id !== session.user.id) {
      Alert.alert("Profile unavailable", "Your profile is still loading. Try again in a moment.");
      return;
    }

    setPhotoBusy(true);
    try {
      const uri = await pickPhoto();
      if (!uri) return;

      let uploadedPath: string;
      try {
        uploadedPath = await uploadProfileAvatarToSupabase(uri, session.user.id);
      } catch (error) {
        throw new Error(
          `The photo could not be uploaded to Storage: ${
            error instanceof Error ? error.message : String(error)
          }. Check the profile-avatar Storage upload policy.`
        );
      }

      try {
        await saveProfileForCurrentUser(session.user.id, profile.username, uploadedPath);
      } catch (error) {
        let cleanupMessage = "";
        try {
          await removeProfileAvatarFromSupabase(uploadedPath);
        } catch (cleanupError) {
          cleanupMessage = ` The uploaded file could not be cleaned up: ${
            cleanupError instanceof Error ? cleanupError.message : String(cleanupError)
          }`;
        }
        throw new Error(
          `The photo uploaded, but its path could not be saved to your profile: ${
            error instanceof Error ? error.message : String(error)
          }. Check your profile update policies.${cleanupMessage}`
        );
      }

      await refreshProfile(session.user.id);
    } catch (error) {
      Alert.alert(
        "Couldn't update profile photo",
        error instanceof Error ? error.message : String(error)
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const signOut = async () => {
    try {
      const { error } = await createPublishingSupabaseClient().auth.signOut();
      if (error) throw error;
    } catch (error) {
      Alert.alert(
        "Couldn't log out",
        error instanceof Error ? error.message : String(error)
      );
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatar} accessibilityLabel="Your avatar" />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]}>
            <Text style={styles.avatarInitial}>{profile?.username?.slice(0, 1).toUpperCase() ?? "?"}</Text>
          </View>
        )}
        <Pressable
          style={({ pressed }) => [styles.photoButton, pressed && styles.pressed]}
          onPress={() => void changeProfilePhoto()}
          disabled={photoBusy}
          accessibilityRole="button"
        >
          {photoBusy ? (
            <ActivityIndicator color={colors.lavender} />
          ) : (
            <Text style={styles.photoButtonText}>
              {avatarUrl ? "Change profile photo" : "Add profile photo"}
            </Text>
          )}
        </Pressable>
        <Text style={styles.name} accessibilityRole="header">
          {profile?.username ?? "Your profile"}
        </Text>
        {!!session?.user.email && <Text style={styles.email}>{session.user.email}</Text>}
        <Pressable
          style={({ pressed }) => [styles.signOutButton, pressed && styles.pressed]}
          onPress={() => void signOut()}
          accessibilityRole="button"
        >
          <Text style={styles.signOutText}>Log out</Text>
        </Pressable>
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
  avatarPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    color: colors.lavender,
    fontSize: 32,
    fontWeight: "800",
  },
  photoButton: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.navyRaised,
  },
  photoButtonText: {
    color: colors.lavender,
    fontSize: 13,
    fontWeight: "700",
  },
  name: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "800",
  },
  email: {
    color: colors.lavender,
    fontSize: 14,
  },
  signOutButton: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: colors.navyRaised,
  },
  signOutText: {
    color: "#E4D2FF",
    fontSize: 14,
    fontWeight: "700",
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
