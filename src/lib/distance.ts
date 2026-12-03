import type { Coordinates } from "@/data/types";

export const METERS_PER_MILE = 1609.344;

/** How close a user must be to a gem's coordinates to collect it. */
export const COLLECT_RADIUS_MILES = 0.1;
export const COLLECT_RADIUS_METERS = COLLECT_RADIUS_MILES * METERS_PER_MILE;

const EARTH_RADIUS_METERS = 6371000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Great-circle distance between two coordinates, in meters (haversine formula). */
export function distanceMeters(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(h));
}

export function isWithinCollectRadius(a: Coordinates, b: Coordinates): boolean {
  return distanceMeters(a, b) <= COLLECT_RADIUS_METERS;
}

/**
 * Every user-facing distance is in miles. Two decimals under a mile, one
 * decimal under ten miles, whole miles beyond that.
 */
export function formatDistance(meters: number): string {
  const miles = meters / METERS_PER_MILE;
  if (miles < 0.01) return "< 0.01 mi";
  if (miles < 1) return `${miles.toFixed(2)} mi`;
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles)} mi`;
}
