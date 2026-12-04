import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { errorMessage } from "@/lib/gemAccess";
import {
  createPublishingSupabaseClient,
  getProfileAvatarUrl,
  type ProfileRow,
} from "@/lib/supabase";
import { colors } from "@/theme/colors";

export default function FriendsScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const userId = session?.user.id;
    if (!userId || session?.user.is_anonymous) {
      setProfiles([]);
      setError("Sign in to view profiles.");
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const { data, error: queryError } = await createPublishingSupabaseClient()
          .from("profiles")
          .select("id, username, avatar_path, created_at")
          .neq("id", userId)
          .order("username", { ascending: true });
        if (queryError) throw queryError;
        if (active) setProfiles(data ?? []);
      } catch (queryError) {
        if (active) setError(errorMessage(queryError));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [session?.user.id, session?.user.is_anonymous]);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back to profile"
        >
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">
          Friends
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.purple} size="large" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>Couldn&apos;t load profiles: {error}</Text>
        </View>
      ) : (
        <FlatList
          data={profiles}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            profiles.length === 0 && styles.emptyList,
            { paddingBottom: insets.bottom + 24 },
          ]}
          renderItem={({ item }) => {
            const username = item.username?.trim() || "Hidden Gems user";
            const avatarUrl = getProfileAvatarUrl(item.avatar_path);
            return (
              <View style={styles.profileRow}>
                {avatarUrl ? (
                  <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarPlaceholder]}>
                    <Text style={styles.avatarInitial}>
                      {username.slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                )}
                <Text style={styles.username}>{username}</Text>
              </View>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.empty}>No other profiles yet.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: colors.navy,
  },
  backButton: {
    minWidth: 56,
    minHeight: 40,
    justifyContent: "center",
  },
  backText: {
    color: "#E4D2FF",
    fontSize: 15,
    fontWeight: "700",
  },
  title: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "800",
  },
  headerSpacer: {
    width: 56,
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: "center",
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 68,
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.card,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.tagBg,
  },
  avatarInitial: {
    color: colors.tagText,
    fontSize: 18,
    fontWeight: "800",
  },
  username: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "700",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  error: {
    color: colors.inkMuted,
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
  },
  empty: {
    color: colors.inkMuted,
    fontSize: 15,
    textAlign: "center",
  },
  pressed: {
    opacity: 0.8,
  },
});
