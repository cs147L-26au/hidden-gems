import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { timeAgo } from "@/components/gem/GemCard";
import { GemStateIcon } from "@/components/icons/GemStateIcon";
import { useGems } from "@/context/GemsContext";
import { useNotifications } from "@/context/NotificationsContext";
import { useUnlockedGems } from "@/context/UnlockedGemsContext";
import { useLocation } from "@/hooks/useLocation";
import { distanceMeters, formatDistance } from "@/lib/distance";
import { collectableGems } from "@/lib/notifications";
import type { Notification } from "@/lib/notifications";
import { colors } from "@/theme/colors";

function describe(item: Notification): string {
  return item.type === "reply" ? "replied to your gem" : "posted a new gem";
}

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { coords } = useLocation();
  const { gems } = useGems();
  const { isUnlocked } = useUnlockedGems();
  const { notifications, seenAt, markSeen } = useNotifications();
  /** What was already seen when this visit began, so new rows stay marked while reading. */
  const [highlightAfter, setHighlightAfter] = useState<number | null>(null);
  const seenAtRef = useRef(seenAt);
  useEffect(() => {
    seenAtRef.current = seenAt;
  }, [seenAt]);
  const loaded = seenAt !== null;

  useFocusEffect(
    useCallback(() => {
      if (!loaded) return;
      setHighlightAfter(seenAtRef.current);
      markSeen();
      // Anything that arrived while the tab was open has been seen too.
      return markSeen;
    }, [loaded, markSeen])
  );

  const nearby = collectableGems(gems, coords, isUnlocked);
  const openGem = (id: string) => router.push(`/gem/${id}`);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}>
      <Text style={styles.heading} accessibilityRole="header">
        Notifications
      </Text>
      <Text style={styles.subheading}>Replies to your gems and new finds from friends.</Text>

      {nearby.length > 0 && (
        <>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            Nearby now
          </Text>
          {nearby.map((gem) => (
            <Pressable
              key={gem.id}
              style={({ pressed }) => [styles.row, styles.rowNearby, pressed && styles.pressed]}
              onPress={() => openGem(gem.id)}
              accessibilityRole="button"
              accessibilityLabel={`${gem.title} is close enough to collect`}
            >
              <View style={styles.gemTile}>
                <GemStateIcon gem={gem} collected={false} size={28} />
              </View>
              <View style={styles.body}>
                <Text style={styles.message}>You can collect a gem here</Text>
                <Text style={styles.gemTitle} numberOfLines={2}>
                  {gem.title}
                </Text>
                {coords && (
                  <Text style={styles.time}>{formatDistance(distanceMeters(coords, gem.coords))} away</Text>
                )}
              </View>
            </Pressable>
          ))}
        </>
      )}

      <Text style={styles.sectionTitle} accessibilityRole="header">
        Activity
      </Text>
      {notifications.length === 0 ? (
        <Text style={styles.empty}>Nothing yet. Replies and friends&apos; new gems show up here.</Text>
      ) : (
        notifications.map((item) => {
          const unread = highlightAfter !== null && Date.parse(item.createdAt) > highlightAfter;
          return (
            <Pressable
              key={item.id}
              style={({ pressed }) => [styles.row, unread && styles.rowUnread, pressed && styles.pressed]}
              onPress={() => openGem(item.gemId)}
              accessibilityRole="button"
              accessibilityLabel={`${unread ? "New. " : ""}${item.actorName} ${describe(item)}, ${item.gemTitle}, ${timeAgo(item.createdAt)}`}
            >
              {item.actorAvatarUrl ? (
                <Image source={{ uri: item.actorAvatarUrl }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarPlaceholder]} />
              )}
              <View style={styles.body}>
                <Text style={styles.message}>
                  <Text style={styles.actor}>{item.actorName}</Text> {describe(item)}
                </Text>
                <Text style={styles.gemTitle} numberOfLines={2}>
                  {item.gemTitle}
                </Text>
                {item.text && (
                  <Text style={styles.quote} numberOfLines={2}>
                    “{item.text}”
                  </Text>
                )}
                <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
              </View>
              {unread && <View style={styles.unreadDot} />}
            </Pressable>
          );
        })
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
  sectionTitle: {
    marginTop: 24,
    marginBottom: 12,
    fontSize: 20,
    fontWeight: "800",
    color: colors.ink,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 12,
    marginBottom: 10,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: "transparent",
    shadowColor: "#2A1F4D",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  rowUnread: {
    backgroundColor: colors.tagBg,
  },
  rowNearby: {
    borderColor: colors.purple,
  },
  pressed: {
    opacity: 0.8,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E6E1F2",
  },
  avatarPlaceholder: {
    backgroundColor: "#514D68",
  },
  gemTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.tagBg,
  },
  body: {
    flex: 1,
    gap: 3,
  },
  message: {
    fontSize: 15,
    lineHeight: 20,
    color: colors.ink,
  },
  actor: {
    fontWeight: "800",
  },
  gemTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.tagText,
  },
  quote: {
    fontSize: 14,
    lineHeight: 19,
    color: colors.ink,
  },
  time: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
    backgroundColor: colors.purple,
  },
  empty: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.inkMuted,
  },
});
