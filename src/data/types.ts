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
  /** Hidden until the gem is collected. */
  description: string;
  /** at most 3 tags */
  tags: string[];
  createdAt: string;
  replies: Reply[];
}
