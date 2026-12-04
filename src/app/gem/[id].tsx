import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";

import { GemDetailScreen } from "@/components/gem/GemDetailScreen";
import { useGems } from "@/context/GemsContext";
import { useUnlockedGems } from "@/context/UnlockedGemsContext";
import { useAuth } from "@/context/AuthContext";
import type { Gem } from "@/data/types";
import { useLocation } from "@/hooks/useLocation";
import { collectSupabaseGem, errorMessage, isGemCollected, isGemOwner } from "@/lib/gemAccess";
import { isOwnReply } from "@/lib/currentUser";
import { deleteGemMedia, saveGemMedia } from "@/lib/gemMedia";
import { getProfileAvatarUrl } from "@/lib/supabase";
import {
  deleteSupabaseGemRow,
  removeGemPreviewFromSupabase,
  removeGemPhotoFromSupabase,
  removeGemVoiceMemoFromSupabase,
} from "@/lib/supabase";

export default function GemDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getGem, updateGem, deleteGem, markRemoteGemCollected, refreshRemoteGems } = useGems();
  // Keeps a just-deleted gem on screen while it closes, instead of "Gem not found."
  const [deleted, setDeleted] = useState<Gem | null>(null);
  const gem = getGem(id) ?? deleted;
  const { status, coords } = useLocation();
  const { unlockedIds, isUnlocked, unlock } = useUnlockedGems();
  const { session, profile } = useAuth();

  if (!gem) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>Gem not found.</Text>
      </View>
    );
  }

  const isOwner = isGemOwner(gem);
  // Back to the map, Chest, Notifications or Profile, whichever opened this.
  const exit = () => (router.canGoBack() ? router.back() : router.replace("/"));

  // Owners never wait on collected state; everyone else needs it to know
  // whether to show the blurred or clear photo.
  if (!isOwner && !unlockedIds) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#ffffff" />
      </View>
    );
  }

  const collected = !isOwner && isGemCollected(gem, isUnlocked);

  const handleCollect = () => {
    if (gem.source !== "supabase") {
      unlock(gem.id);
      return;
    }
    if (!coords) {
      Alert.alert("Couldn't collect gem", "Your current location is unavailable.");
      return;
    }

    void collectSupabaseGem(gem.id, coords)
      .then((confirmed) => {
        if (!confirmed) {
          Alert.alert("Couldn't collect gem", "Move within 0.1 miles and try again.");
          return;
        }
        markRemoteGemCollected(gem.id);
        unlock(gem.id);
        void refreshRemoteGems();
      })
      .catch((error: unknown) => {
        Alert.alert("Couldn't collect gem", errorMessage(error));
      });
  };

  const confirmDelete = () => {
    Alert.alert("Delete this post?", `"${gem.title}" will be removed from the map and your Chest. This can't be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => void (async () => {
          try {
            if (gem.source === "supabase") await deleteSupabaseGemRow(gem.id);
            setDeleted(gem);
            deleteGem(gem.id);

            let cleanupWarning: string | null = null;
            if (gem.source === "supabase" && gem.previewPhotoPath) {
              try {
                await removeGemPreviewFromSupabase(gem.id, gem.previewPhotoPath);
              } catch (error) {
                cleanupWarning = `The gem was deleted, but its blurred preview couldn't be removed: ${errorMessage(error)}`;
              }
            }
            if (gem.source === "supabase" && gem.photoPath) {
              try {
                await removeGemPhotoFromSupabase(gem.photoPath);
              } catch (error) {
                cleanupWarning = [
                  cleanupWarning,
                  `The gem was deleted, but its photo couldn't be removed: ${errorMessage(error)}`,
                ].filter(Boolean).join(" ");
              }
            } else {
              deleteGemMedia(gem.photoUrl);
            }
            if (gem.source === "supabase" && gem.voiceMemo?.path) {
              try {
                await removeGemVoiceMemoFromSupabase(gem.id, gem.voiceMemo.path);
              } catch (error) {
                cleanupWarning = [
                  cleanupWarning,
                  `The gem was deleted, but its voice memo couldn't be removed: ${errorMessage(error)}`,
                ].filter(Boolean).join(" ");
              }
            }
            deleteGemMedia(gem.voiceMemo?.uri);
            gem.replies.forEach((reply) => deleteGemMedia(reply.photoUrl));
            exit();
            if (cleanupWarning) Alert.alert("Gem deleted", cleanupWarning);
          } catch (error) {
            Alert.alert("Couldn't delete gem", errorMessage(error));
          }
        })(),
      },
    ]);
  };

  return (
    <GemDetailScreen
      key={gem.id}
      gem={gem}
      isOwner={isOwner}
      canManage={isOwner}
      collected={collected}
      locationStatus={status}
      userCoords={coords}
      onCollect={handleCollect}
      onExit={exit}
      onEdit={() => router.push({ pathname: "/edit/[id]", params: { id: gem.id } })}
      onDelete={confirmDelete}
      onReply={async ({ text, photoUri }) => {
        const replyId = `reply-${Date.now()}`;
        const photoUrl = photoUri
          ? await saveGemMedia(photoUri, `${gem.id}-${replyId}-photo`)
          : undefined;
        updateGem({
          ...gem,
          replies: [
            ...gem.replies,
            {
              id: replyId,
              authorId: session?.user.id ?? "",
              authorName: profile?.username ?? "Hidden Gems user",
              authorAvatarUrl: getProfileAvatarUrl(profile?.avatar_path) ?? "",
              text: text.trim(),
              createdAt: new Date().toISOString(),
              photoUrl,
            },
          ],
        });
      }}
      onEditReply={(replyId, text) => {
        const reply = gem.replies.find((item) => item.id === replyId);
        if (!reply || !isOwnReply(reply, session?.user.id, profile?.username)) return;
        updateGem({
          ...gem,
          replies: gem.replies.map((item) =>
            item.id === replyId ? { ...item, text: text.trim() } : item
          ),
        });
      }}
      onDeleteReply={(replyId) => {
        const reply = gem.replies.find((item) => item.id === replyId);
        if (!reply || !isOwnReply(reply, session?.user.id, profile?.username)) return;
        deleteGemMedia(reply.photoUrl);
        updateGem({
          ...gem,
          replies: gem.replies.filter((item) => item.id !== replyId),
        });
      }}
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
