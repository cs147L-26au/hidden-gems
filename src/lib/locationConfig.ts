import type { Coordinates } from "@/data/types";

/**
 * Where the map sits while live location is loading or unavailable
 * (Stanford Main Quad). Change this one constant to move the fallback.
 */
export const FALLBACK_COORDS: Coordinates = {
  latitude: 37.4275,
  longitude: -122.1697,
};

export const FALLBACK_REGION = {
  ...FALLBACK_COORDS,
  latitudeDelta: 0.045,
  longitudeDelta: 0.045,
};
