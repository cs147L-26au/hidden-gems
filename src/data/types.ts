export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Reply {
  id: string;
  authorId?: string;
  authorName: string;
  authorAvatarUrl: string;
  text: string;
  createdAt: string;
  photoUrl?: string;
}

/** A track picked from the iTunes catalog. */
export interface Song {
  id: string;
  title: string;
  artist: string;
  artworkUrl?: string;
  /** About 30 seconds of audio; a few tracks don't have one. */
  previewUrl?: string;
  /** The track's Apple Music page. */
  storeUrl: string;
}

export interface VoiceMemo {
  uri: string;
  durationSec: number;
}

export interface Gem {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerAvatarUrl: string;
  source?: "supabase";
  supabaseAccess?: {
    isOwner: boolean;
    isCollected: boolean;
  };
  /** Shown even while locked, so it must hint at the gem without naming the place. */
  title: string;
  coords: Coordinates;
  /** Place name; hidden until the gem is collected. */
  locationLabel: string;
  /** Street address looked up from the coordinates. Always visible. */
  address?: string;
  /** Optional; blurred until the gem is collected. */
  photoUrl?: string;
  /** Private Supabase Storage object path for remote gem photos. */
  photoPath?: string;
  /** Private, pre-blurred preview path. Only owners and collectors can read this value. */
  previewPhotoPath?: string;
  /** Short-lived signed URL for the pre-blurred preview. */
  previewPhotoUrl?: string;
  /** Hidden until the gem is collected. */
  description: string;
  /** Optional; hidden until the gem is collected. */
  song?: Song;
  /** Optional; hidden until the gem is collected. Saved on this device only. */
  voiceMemo?: VoiceMemo;
  /** at most 3 tags */
  tags: string[];
  createdAt: string;
  replies: Reply[];
}
