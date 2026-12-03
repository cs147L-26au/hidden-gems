import type { Coordinates } from "@/data/types";

/** Photon: free place search over OpenStreetMap data. No key; meant for light use. */
const SEARCH_URL = "https://photon.komoot.io/api/";
const RESULT_LIMIT = 5;

export interface Place {
  id: string;
  name: string;
  /** Street, city and so on, to tell same-named places apart. */
  detail: string;
  coords: Coordinates;
  /** How much map to show around it, in degrees. */
  span: number;
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_type?: string;
    osm_id?: number;
    type?: string;
    name?: string;
    housenumber?: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    /** [west, north, east, south] */
    extent?: [number, number, number, number];
  };
}

/** Frames the place's outline, without zooming out absurdly (Tokyo's includes far-off islands). */
function spanFor({ type, extent }: PhotonFeature["properties"]): number {
  if (!extent) return 0.008;
  const [west, north, east, south] = extent;
  const widest = type === "country" ? 40 : type === "state" ? 8 : 0.4;
  return Math.min(widest, Math.max(0.006, Math.max(north - south, east - west) * 1.2));
}

function toPlace(feature: PhotonFeature, index: number): Place | null {
  const p = feature.properties;
  const [longitude, latitude] = feature.geometry.coordinates;
  const street = [p.housenumber, p.street].filter(Boolean).join(" ");
  const name = p.name ?? street;
  if (!name) return null;
  const detail = [...new Set([street, p.city, p.state, p.country])].filter((part) => part && part !== name).join(", ");
  return {
    id: `${p.osm_type}${p.osm_id}-${index}`,
    name,
    detail,
    coords: { latitude, longitude },
    span: spanFor(p),
  };
}

/**
 * Places matching what's typed, favoring ones near `near`. Only a rough version
 * of that point (about 7 miles) is sent.
 */
export async function searchPlaces(term: string, near: Coordinates, signal?: AbortSignal): Promise<Place[]> {
  const url =
    `${SEARCH_URL}?q=${encodeURIComponent(term.trim())}&limit=${RESULT_LIMIT}&lang=en` +
    `&lat=${near.latitude.toFixed(1)}&lon=${near.longitude.toFixed(1)}`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Search isn't working right now. Please try again.");
  const body = (await response.json()) as { features?: PhotonFeature[] };
  const places = (body.features ?? []).map(toPlace).filter((place): place is Place => !!place);
  // The same place is often mapped several times.
  return places.filter(
    (place, i) => places.findIndex((other) => other.name === place.name && other.detail === place.detail) === i
  );
}
