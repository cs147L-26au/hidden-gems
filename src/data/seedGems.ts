import type { Gem } from "@/data/types";

/**
 * Mock data standing in for the real backend. Photos are static stock
 * image URLs (no Cloudinary yet — that lands with the Create a Gem
 * milestone). Coordinates are real Stanford-campus / downtown Palo
 * Alto spots so the markers and the collect proximity check line up;
 * see devLocationOverride.ts for how the near/far demo works.
 */
export const SEED_GEMS: Gem[] = [
  {
    id: "gem-hoover-tower",
    ownerId: "user-natalia",
    ownerName: "yoitsnatalia",
    ownerAvatarUrl: "https://i.pravatar.cc/150?img=47",
    title: "Golden-hour lawn with a skyline view",
    coords: { latitude: 37.4275, longitude: -122.1697 },
    locationLabel: "Hoover Tower lawn",
    photoUrl: "https://images.unsplash.com/photo-1562774053-701939374585?w=900&q=80",
    description:
      "I loved the spot, 10/10 would recommend! The view from the lawn at golden hour is unreal and it's never too busy.",
    tags: ["outdoors", "landmark", "architecture"],
    createdAt: "2026-11-03T18:00:00Z",
    replies: [
      {
        id: "reply-1",
        authorName: "jacob",
        authorAvatarUrl: "https://i.pravatar.cc/150?img=12",
        text: "Thanks for posting Natalia! The view was incredible!",
        createdAt: "2026-11-04T09:00:00Z",
      },
      {
        id: "reply-2",
        authorName: "eshyyy",
        authorAvatarUrl: "https://i.pravatar.cc/150?img=32",
        text: "If u go, please link!",
        createdAt: "2026-11-04T12:30:00Z",
      },
    ],
  },
  {
    id: "gem-coho",
    ownerId: "user-me",
    ownerName: "cubbot",
    ownerAvatarUrl: "https://i.pravatar.cc/150?img=68",
    title: "The best latte on campus",
    coords: { latitude: 37.4253, longitude: -122.17 },
    locationLabel: "The CoHo",
    photoUrl: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900&q=80",
    description:
      "Best coffee on campus, tucked right by the student union. Go early before the lines start.",
    tags: ["morning", "coffee", "chill"],
    createdAt: "2026-11-05T08:15:00Z",
    replies: [
      {
        id: "reply-3",
        authorName: "billyjoe",
        authorAvatarUrl: "https://i.pravatar.cc/150?img=5",
        text: "Adding this to my list, looks amazing",
        createdAt: "2026-11-05T10:00:00Z",
      },
    ],
  },
  {
    id: "gem-university-ave",
    ownerId: "user-esha",
    ownerName: "eshyyy",
    ownerAvatarUrl: "https://i.pravatar.cc/150?img=32",
    title: "Sunset patio for people-watching",
    coords: { latitude: 37.4459, longitude: -122.1612 },
    locationLabel: "University Ave, Palo Alto",
    photoUrl: "https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=900&q=80",
    description: "If u go, please link! The patio seating here is unreal at sunset.",
    tags: ["sunset", "view"],
    createdAt: "2026-11-02T20:45:00Z",
    replies: [],
  },
  {
    id: "gem-the-dish",
    ownerId: "user-me",
    ownerName: "cubbot",
    ownerAvatarUrl: "https://i.pravatar.cc/150?img=68",
    title: "Quiet sunrise hike with a big view",
    coords: { latitude: 37.4089, longitude: -122.1611 },
    locationLabel: "The Dish trailhead",
    photoUrl: "https://images.unsplash.com/photo-1551632811-561732d1e306?w=900&q=80",
    description: "Perfect for a quiet morning hike, way fewer people than you'd expect.",
    tags: ["adventurous", "view"],
    createdAt: "2026-11-01T14:00:00Z",
    replies: [],
  },
  {
    id: "gem-lake-lagunita",
    ownerId: "user-kenny",
    ownerName: "billyjoe",
    ownerAvatarUrl: "https://i.pravatar.cc/150?img=5",
    title: "Hidden lakeside sunset walk",
    coords: { latitude: 37.4194, longitude: -122.1746 },
    locationLabel: "Lake Lagunita",
    photoUrl: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=900&q=80",
    description: "Awesome spot when it's actually got water in it — great for a sunset walk.",
    tags: ["beautiful", "outdoors"],
    createdAt: "2026-10-30T16:20:00Z",
    replies: [
      {
        id: "reply-4",
        authorName: "cubbot",
        authorAvatarUrl: "https://i.pravatar.cc/150?img=68",
        text: "I got a photo bro!",
        createdAt: "2026-10-30T18:00:00Z",
      },
    ],
  },
  {
    id: "gem-stanford-shopping-center",
    ownerId: "user-natalia",
    ownerName: "yoitsnatalia",
    ownerAvatarUrl: "https://i.pravatar.cc/150?img=47",
    title: "A food court find worth the trip",
    coords: { latitude: 37.4432, longitude: -122.1719 },
    locationLabel: "Stanford Shopping Center",
    photoUrl: "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=900&q=80",
    description: "Good food court find, way better than the usual spots nearby.",
    tags: ["food", "chill"],
    createdAt: "2026-10-28T12:00:00Z",
    replies: [],
  },
  // Two uncollected friends' gems a short walk apart near the Main Quad, so
  // `scripts/simulate-location.sh quad` puts you in range of both at once.
  {
    id: "gem-main-quad-arcade",
    ownerId: "user-esha",
    ownerName: "eshyyy",
    ownerAvatarUrl: "https://i.pravatar.cc/150?img=32",
    title: "Shady arcade bench for reading between classes",
    coords: { latitude: 37.427, longitude: -122.1708 },
    locationLabel: "Main Quad arcade",
    photoUrl: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=900&q=80",
    description:
      "Cool stone, quiet, and always a free bench in the afternoon. Bring a book and lose an hour.",
    tags: ["study", "quiet", "shade"],
    createdAt: "2026-11-14T15:00:00Z",
    replies: [],
  },
  {
    id: "gem-memorial-church",
    ownerId: "user-kenny",
    ownerName: "billyjoe",
    ownerAvatarUrl: "https://i.pravatar.cc/150?img=5",
    title: "Stained glass that glows around noon",
    coords: { latitude: 37.4268, longitude: -122.1701 },
    locationLabel: "Memorial Church",
    photoUrl: "https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=900&q=80",
    description:
      "Step inside right around midday when the sun hits the windows. The colors on the floor are wild.",
    tags: ["art", "architecture", "calm"],
    createdAt: "2026-11-16T12:10:00Z",
    replies: [],
  },
];
