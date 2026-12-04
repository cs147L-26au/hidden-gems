import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { timeAgo } from "@/components/gem/GemCard";
import { ReplyList } from "@/components/gem/ReplyList";
import { SongCard } from "@/components/gem/SongCard";
import { TagChips } from "@/components/gem/TagChips";
import { VoiceMemoPlayer } from "@/components/gem/VoiceMemoPlayer";
import { PinIcon } from "@/components/icons/NavIcons";
import type { Gem } from "@/data/types";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { formatDistance } from "@/lib/distance";
import { openWalkingDirections } from "@/lib/directions";

const REVEAL_MS = 650;

interface GemPostProps {
  gem: Gem;
  /** Shows everything: the gem is collected, or it's the user's own. */
  revealed: boolean;
  /** Adds the "Collected" note. */
  collected: boolean;
  distance: number | null;
  /** Look only, for checking a gem before it's posted. */
  preview?: boolean;
  onEditReply?: (replyId: string, text: string) => void;
  onDeleteReply?: (replyId: string) => void;
}

function WalkIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Circle cx={13} cy={4.5} r={1.8} fill="#ffffff" />
      <Path
        d="M10 21l2-6 3 3v3M9 12l2-4 4 2 2 3M11 8l-3 2v3"
        stroke="#ffffff"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function CheckIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="#9FE3B8"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * A gem's post. The gem screen and the Add a Gem preview both render this,
 * so what's hidden in one is always hidden in the other.
 */
export function GemPost({
  gem,
  revealed,
  collected,
  distance,
  preview = false,
  onEditReply,
  onDeleteReply,
}: GemPostProps) {
  const reduceMotion = useReduceMotion();
  const [showBlur, setShowBlur] = useState(!revealed);
  const blurOpacity = useRef(new Animated.Value(revealed ? 0 : 1)).current;
  const photoUrl = revealed
    ? gem.photoUrl ?? gem.previewPhotoUrl
    : gem.previewPhotoUrl ?? (gem.source === "supabase" ? undefined : gem.photoUrl);
  const blurPhotoUrl = gem.previewPhotoUrl ?? gem.photoUrl;

  // Clear the blur in place the moment the gem is collected.
  useEffect(() => {
    if (!revealed || !showBlur) return;
    if (gem.source === "supabase" && gem.previewPhotoUrl && !gem.photoUrl) return;
    if (reduceMotion) {
      blurOpacity.setValue(0);
      setShowBlur(false);
      return;
    }
    Animated.timing(blurOpacity, {
      toValue: 0,
      duration: REVEAL_MS,
      useNativeDriver: true,
    }).start(() => setShowBlur(false));
  }, [
    revealed,
    showBlur,
    reduceMotion,
    blurOpacity,
    gem.source,
    gem.previewPhotoUrl,
    gem.photoUrl,
  ]);

  return (
    <View style={styles.post}>
      <View style={styles.authorRow}>
        {gem.ownerAvatarUrl ? (
          <Image source={{ uri: gem.ownerAvatarUrl }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder]} />
        )}
        <View style={styles.authorText}>
          <Text style={styles.name}>{gem.ownerName}</Text>
          <Text style={styles.meta}>{timeAgo(gem.createdAt)}</Text>
        </View>
      </View>

      {photoUrl && (
        <View>
          <View style={styles.photoCard}>
            <Image
              source={{ uri: photoUrl }}
              style={styles.photo}
              accessibilityLabel={
                revealed ? `Photo of ${gem.locationLabel}` : undefined
              }
            />
            {showBlur && blurPhotoUrl && (
              <Animated.View
                style={[styles.fill, { opacity: blurOpacity }]}
                pointerEvents="none"
                accessibilityLabel="Blurred photo"
              >
                <Image
                  source={{ uri: blurPhotoUrl }}
                  style={styles.photo}
                  blurRadius={gem.previewPhotoUrl ? 0 : 40}
                />
                <View style={styles.blurScrim} />
              </Animated.View>
            )}
          </View>
        </View>
      )}

      <View style={styles.titleBlock}>
        <Text style={styles.title} accessibilityRole="header">
          {gem.title}
        </Text>
        <View style={styles.metaRow}>
          {collected && (
            <View
              style={styles.inlineRow}
              accessibilityLabel="Status: Collected"
            >
              <CheckIcon />
              <Text style={styles.collected}>Collected</Text>
            </View>
          )}
          {distance !== null && (
            <Text style={styles.distance}>{formatDistance(distance)} away</Text>
          )}
          {/* Opens the device's Maps app with walking directions (coordinates
              only, so an uncollected gem's place name stays hidden). */}
          <Pressable
            style={({ pressed }) => [
              styles.takeMeThere,
              pressed && styles.takeMeTherePressed,
            ]}
            onPress={() => openWalkingDirections(gem.coords)}
            disabled={preview}
            accessibilityRole="button"
            accessibilityHint="Opens walking directions in Maps"
          >
            <WalkIcon />
            <Text style={styles.takeMeThereText}>Take me there</Text>
          </Pressable>
        </View>
        {revealed && gem.locationLabel.trim().length > 0 && (
          <View style={styles.inlineRow}>
            <PinIcon color="#C9C6DA" size={15} />
            <Text style={styles.location}>{gem.locationLabel}</Text>
          </View>
        )}
      </View>

      {revealed &&
        typeof gem.description === "string" &&
        gem.description.trim().length > 0 && (
          <Text style={styles.description}>{gem.description}</Text>
        )}

      <TagChips tags={gem.tags} />

      {revealed && gem.song && <SongCard song={gem.song} disabled={preview} />}
      {revealed && gem.voiceMemo && <VoiceMemoPlayer uri={gem.voiceMemo.uri} />}

      {revealed && (
        <ReplyList
          replies={gem.replies}
          onEditReply={onEditReply}
          onDeleteReply={onDeleteReply}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  post: {
    gap: 16,
  },
  fill: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarPlaceholder: {
    backgroundColor: "#514D68",
  },
  authorText: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 17,
  },
  meta: {
    color: "#A9A5C9",
    fontSize: 14,
  },
  inlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  location: {
    flexShrink: 1,
    color: "#C9C6DA",
    fontSize: 15,
  },
  address: {
    color: "#A9A5C9",
    fontSize: 14,
  },
  lockedNote: {
    color: "#A9A5C9",
    fontSize: 15,
    lineHeight: 21,
  },
  photoCard: {
    borderRadius: 18,
    overflow: "hidden",
    aspectRatio: 4 / 3,
    backgroundColor: "#26243A",
  },
  photo: {
    width: "100%",
    height: "100%",
  },
  blurScrim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(16,14,30,0.25)",
  },
  photoCaption: {
    marginTop: 8,
    color: "#A9A5C9",
    fontSize: 14,
    textAlign: "center",
  },
  titleBlock: {
    gap: 6,
  },
  title: {
    color: "#ffffff",
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 14,
    rowGap: 4,
  },
  collected: {
    color: "#9FE3B8",
    fontSize: 15,
    fontWeight: "600",
  },
  distance: {
    color: "#E4D2FF",
    fontSize: 16,
    fontWeight: "700",
  },
  takeMeThere: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "rgba(203,163,255,0.7)",
  },
  takeMeTherePressed: {
    backgroundColor: "rgba(203,163,255,0.18)",
  },
  takeMeThereText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  description: {
    color: "#EDEBF5",
    fontSize: 17,
    lineHeight: 25,
  },
});
