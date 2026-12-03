import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";

import { GemDetailScreen } from "@/components/gem/GemDetailScreen";
import { useGems } from "@/context/GemsContext";
import { useUnlockedGems } from "@/context/UnlockedGemsContext";
import type { Gem } from "@/data/types";
import { useLocation } from "@/hooks/useLocation";
import { collectSupabaseGem, errorMessage, isGemCollected, isGemOwner } from "@/lib/gemAccess";
import { CURRENT_USER, isOwnReply } from "@/lib/currentUser";
import { deleteGemMedia, saveGemMedia } from "@/lib/gemMedia";

export default function GemDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getGem, updateGem, deleteGem, markRemoteGemCollected } = useGems();
  // Keeps a just-deleted gem on screen while it closes, instead of "Gem not found."
  const [deleted, setDeleted] = useState<Gem | null>(null);
  const gem = getGem(id) ?? deleted;
  const { status, coords } = useLocation();
  const { unlockedIds, isUnlocked, unlock } = useUnlockedGems();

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
        onPress: () => {
          setDeleted(gem);
          deleteGem(gem.id);
          deleteGemMedia(gem.photoUrl);
          deleteGemMedia(gem.voiceMemo?.uri);
          gem.replies.forEach((reply) => {
            deleteGemMedia(reply.photoUrl);
          });
          exit();
        },
      },
    ]);
  };

  return (
    <GemDetailScreen
      key={gem.id}
      gem={gem}
      isOwner={isOwner}
      canManage={gem.source !== "supabase" && isOwner}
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
              authorId: CURRENT_USER.id,
              authorName: CURRENT_USER.name,
              authorAvatarUrl: CURRENT_USER.avatarUrl,
              text: text.trim(),
              createdAt: new Date().toISOString(),
              photoUrl,
            },
          ],
        });
      }}
      onEditReply={(replyId, text) => {
        const reply = gem.replies.find((item) => item.id === replyId);
        if (!reply || !isOwnReply(reply)) return;
        updateGem({
          ...gem,
          replies: gem.replies.map((item) =>
            item.id === replyId ? { ...item, text: text.trim() } : item
          ),
        });
      }}
      onDeleteReply={(replyId) => {
        const reply = gem.replies.find((item) => item.id === replyId);
        if (!reply || !isOwnReply(reply)) return;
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
