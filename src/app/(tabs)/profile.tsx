import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GemStateIcon } from "@/components/icons/GemStateIcon";
import { useAuth } from "@/context/AuthContext";
import { useGems } from "@/context/GemsContext";
import { useUnlockedGems } from "@/context/UnlockedGemsContext";
import { errorMessage, isGemCollected, isGemOwnedBy, isGemOwner } from "@/lib/gemAccess";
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

function Stat({ value, label, onPress }: { value: number | null; label: string; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.stat, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${value ?? "Unavailable"} ${label}`}
    >
      <Text style={styles.statValue} maxFontSizeMultiplier={1.4}>
        {value ?? "—"}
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
  const [friendsCount, setFriendsCount] = useState<number | null>(null);
  const [friendsCountLoading, setFriendsCountLoading] = useState(true);
  const [friendsCountError, setFriendsCountError] = useState<string | null>(null);

  const myGems = gems.filter((gem) => isGemOwnedBy(gem, session?.user.id));
  const collectedCount = gems.filter((gem) => !isGemOwner(gem) && isGemCollected(gem, isUnlocked)).length;
  const avatarUrl = getProfileAvatarUrl(profile?.avatar_path);

  useEffect(() => {
    let active = true;
    const userId = session?.user.id;
    if (!userId) {
      setFriendsCount(null);
      setFriendsCountLoading(false);
      setFriendsCountError("Sign in to load profiles.");
      return () => {
        active = false;
      };
    }

    setFriendsCountLoading(true);
    setFriendsCount(null);
    setFriendsCountError(null);
    void (async () => {
      try {
        const { count, error } = await createPublishingSupabaseClient()
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .neq("id", userId);
        if (error) throw error;
        if (count === null) throw new Error("Supabase did not return the profile count.");
        if (active) setFriendsCount(count);
      } catch (error) {
        if (active) setFriendsCountError(errorMessage(error));
      } finally {
        if (active) setFriendsCountLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [session?.user.id]);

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
        <Pressable
          style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
          onPress={() => void changeProfilePhoto()}
          disabled={photoBusy}
          accessibilityRole="button"
          accessibilityLabel={avatarUrl ? "Change profile photo" : "Add profile photo"}
          accessibilityHint="Opens your photo library"
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarInitial}>{profile?.username?.slice(0, 1).toUpperCase() ?? "?"}</Text>
          )}
          {photoBusy && (
            <View style={styles.avatarOverlay}>
              <ActivityIndicator color={colors.lavender} />
            </View>
          )}
        </Pressable>
        <Text style={styles.name} accessibilityRole="header">
          {profile?.username ?? "Your profile"}
        </Text>
        {!!session?.user.email && <Text style={styles.email}>{session.user.email}</Text>}
        <Pressable
          style={({ pressed }) => [
            styles.signOutButton,
            { top: insets.top + 8 },
            pressed && styles.pressed,
          ]}
          onPress={() => void signOut()}
          accessibilityRole="button"
        >
          <Text style={styles.signOutText}>Log out</Text>
        </Pressable>
        <View style={styles.stats}>
          <Stat value={myGems.length} label="Posted" onPress={() => router.navigate("/chest")} />
          <Stat value={collectedCount} label="Collected" onPress={() => router.navigate("/chest")} />
          <Stat
            value={friendsCountLoading ? null : friendsCount}
            label="Friends"
            onPress={() => router.push("/friends")}
          />
        </View>
        {!!friendsCountError && (
          <Text style={styles.friendsCountError} accessibilityRole="alert">
            Couldn&apos;t load friends: {friendsCountError}
          </Text>
        )}
      </View>

      <View style={styles.sections}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Gallery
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
    position: "relative",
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
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(23, 22, 31, 0.55)",
  },
  avatarInitial: {
    color: colors.lavender,
    fontSize: 32,
    fontWeight: "800",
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
    position: "absolute",
    right: 16,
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
  friendsCountError: {
    alignSelf: "stretch",
    color: "#FFB4AB",
    fontSize: 13,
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
