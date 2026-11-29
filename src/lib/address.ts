import * as Location from "expo-location";

import type { Coordinates } from "@/data/types";

/** "37.42750, -122.16970": five decimals is about a meter, plenty for a gem. */
export function formatCoords({ latitude, longitude }: Coordinates): string {
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

/**
 * Street address for a spot (or just its city), or null when the device can't find one
 * (offline, middle of a field, or the OS geocoder is rate limiting).
 * Everyone can see this, so it leaves out landmark names (`place.name` and
 * `formattedAddress` can include them), which could give away the hidden spot.
 * Callers keep the coordinates either way, so the gem can still post.
 */
export async function lookUpAddress(coords: Coordinates): Promise<string | null> {
  try {
    const [place] = await Location.reverseGeocodeAsync(coords);
    if (!place) return null;
    const street = [place.streetNumber, place.street].filter(Boolean).join(" ");
    const parts = [street, place.city ?? place.subregion, place.region].filter(
      (part): part is string => !!part
    );
    // Drop repeats like "Stanford, Stanford, CA".
    const unique = parts.filter((part, i) => parts.indexOf(part) === i);
    return unique.length > 0 ? unique.join(", ") : null;
  } catch {
    return null;
  }
}
