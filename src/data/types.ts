export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Reply {
  id: string;
  authorName: string;
  authorAvatarUrl: string;
  text: string;
  createdAt: string;
}

export interface Gem {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerAvatarUrl: string;
  /** Shown even while locked, so it must hint at the gem without naming the place. */
  title: string;
  coords: Coordinates;
  /** Place name; hidden until the gem is collected. */
  locationLabel: string;
  photoUrl: string;
  description: string;
  /** at most 3 tags */
  tags: string[];
  createdAt: string;
  replies: Reply[];
}
