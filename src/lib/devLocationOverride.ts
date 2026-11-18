import type { Coordinates } from "@/data/types";

/**
 * OFF by default — real, live device location (foreground permission
 * + watchPositionAsync) is what drives the map dot and collect
 * eligibility normally, including in Expo Go on a physical device.
 *
 * Flip this to `true` only when testing on a SIMULATOR with no real
 * GPS: the iOS Simulator lets you fake a device location (Features >
 * Location), but if you'd rather not, this pins "current location" to
 * a fixed coordinate instead. Never ship this as `true`.
 */
export const DEV_LOCATION_OVERRIDE_ENABLED = false;

/** Exactly at the Hoover Tower gem in seedGems.ts: inside the unlock radius. */
export const DEV_LOCATION_OVERRIDE_NEAR: Coordinates = {
  latitude: 37.4275,
  longitude: -122.1697,
};

/** Stanford Stadium: over a km from every seed gem, stays locked. */
export const DEV_LOCATION_OVERRIDE_FAR: Coordinates = {
  latitude: 37.4347,
  longitude: -122.161,
};

/**
 * Flip between DEV_LOCATION_OVERRIDE_NEAR and _FAR to demo the locked vs.
 * unlocked states without moving the simulator's simulated GPS.
 */
export const DEV_LOCATION_OVERRIDE_COORDS = DEV_LOCATION_OVERRIDE_NEAR;
