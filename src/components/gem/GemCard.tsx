import type { ReactNode } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
// Gesture-handler touchable: an RN Pressable inside the bottom sheet had its
// press cancelled by the sheet's pan gesture, so taps never opened the gem.
import { TouchableOpacity } from "react-native-gesture-handler";

import { TagChips } from "@/components/gem/TagChips";
import { GemStateIcon } from "@/components/icons/GemStateIcon";
import { PinIcon } from "@/components/icons/NavIcons";
import { GemMarker } from "@/components/map/GemMarker";
import { useUnlockedGems } from "@/context/UnlockedGemsContext";
import type { Gem } from "@/data/types";
import { isGemCollected, isGemOwner } from "@/lib/gemAccess";
import { formatDistance } from "@/lib/distance";
import { colors } from "@/theme/colors";

/** How long ago something was posted, Instagram style: "now", "5 min ago", "2 days ago". */
export function timeAgo(iso: string): string {
  const posted = new Date(iso).getTime();
  if (Number.isNaN(posted)) return "";
  const minutes = Math.floor((Date.now() - posted) / (1000 * 60));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes} min ago`;
  const ago = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return ago(hours, "hr");
  const days = Math.floor(hours / 24);
  if (days < 7) return ago(days, "day");
  return ago(Math.floor(days / 7), "week");
}

/** Feed rows scale with the user's text size, up to a point that keeps a row readable at a glance. */
const CARD_MAX_SCALE = 1.6;

interface GemCardProps {
  gem: Gem;
  distanceMeters: number | null;
  onPress: (gem: Gem) => void;
  /** Outlined as the current map preview (after "Show on Map"). */
  highlighted?: boolean;
  /** Extra controls under the card body (e.g. the Chest's actions). */
  footer?: ReactNode;
}

/**
 * Gem row used in the map slider and the Chest. The title gets its own
 * full-width line (the detail screen shows it in full); the distance
 * sits under the photo. Uncollected gems keep the place name hidden and
 * the photo blurred.
 */
export function GemCard({ gem, distanceMeters, onPress, highlighted = false, footer }: GemCardProps) {
  const { isUnlocked } = useUnlockedGems();
  const own = isGemOwner(gem);
  const collected = !own && isGemCollected(gem, isUnlocked);
  const revealed = own || collected;
  const photoUrl = revealed
    ? gem.photoUrl ?? gem.previewPhotoUrl
    : gem.previewPhotoUrl ?? (gem.source === "supabase" ? undefined : gem.photoUrl);

  return (
    <View style={[styles.card, highlighted && styles.cardHighlighted]}>
      <TouchableOpacity
        style={styles.inner}
        activeOpacity={0.85}
        onPress={() => onPress(gem)}
        accessibilityRole="button"
        accessibilityLabel={`${gem.title}, ${own ? "your gem" : collected ? "collected" : "uncollected"}${
          distanceMeters !== null ? `, ${formatDistance(distanceMeters)} away` : ""
        }`}
      >
        <Text style={styles.title} numberOfLines={1} maxFontSizeMultiplier={CARD_MAX_SCALE}>
          {gem.title}
        </Text>
        <View style={styles.row}>
          <GemMarker gem={gem} collected={collected} size={44} />
          <View style={styles.body}>
            <Text style={styles.meta} numberOfLines={1} maxFontSizeMultiplier={CARD_MAX_SCALE}>
              {gem.ownerName} · {timeAgo(gem.createdAt)}
            </Text>
            {revealed && gem.locationLabel.trim().length > 0 && (
              <View style={styles.locationRow}>
                <PinIcon color={colors.inkMuted} size={12} />
                <Text style={styles.location} numberOfLines={1} maxFontSizeMultiplier={CARD_MAX_SCALE}>
                  {gem.locationLabel}
                </Text>
              </View>
            )}
            <TagChips tags={gem.tags} tone="light" compact maxFontSizeMultiplier={CARD_MAX_SCALE} />
          </View>
          <View style={styles.photoColumn}>
            {photoUrl ? (
              <Image
                source={{ uri: photoUrl }}
                style={styles.thumbnail}
                blurRadius={revealed || gem.previewPhotoUrl ? 0 : 18}
                accessibilityLabel={revealed ? `Photo of ${gem.locationLabel}` : "Blurred photo"}
              />
            ) : (
              // No photo: a gem tile in its spot keeps rows aligned.
              <View style={[styles.thumbnail, styles.noPhoto]}>
                <GemStateIcon gem={gem} collected={collected} size={36} />
              </View>
            )}
            {distanceMeters !== null && (
              <Text style={styles.distance} numberOfLines={1} maxFontSizeMultiplier={CARD_MAX_SCALE}>
                {formatDistance(distanceMeters)}
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    backgroundColor: colors.card,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: "transparent",
    shadowColor: "#2A1F4D",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  cardHighlighted: {
    borderColor: colors.purple,
  },
  inner: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 8,
    borderRadius: 16,
  },
  title: {
    fontWeight: "700",
    fontSize: 16,
    lineHeight: 21,
    color: colors.ink,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  body: {
    flex: 1,
    gap: 5,
    minWidth: 0,
    paddingTop: 2,
  },
  meta: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  location: {
    flexShrink: 1,
    fontSize: 13,
    color: colors.inkMuted,
  },
  photoColumn: {
    alignItems: "center",
    gap: 4,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: 12,
  },
  noPhoto: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.tagBg,
  },
  distance: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.tagText,
  },
});
