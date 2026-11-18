/**
 * Lighter, quieter Google Maps style (Android's default provider) so
 * gem markers stand out against the roads/labels. iOS uses MapView's
 * built-in `mutedStandard` mapType instead, which does the same thing
 * on Apple Maps without a custom style array.
 */
export const LIGHT_MAP_STYLE = [
  { elementType: "geometry", stylers: [{ color: "#f5f5f3" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#9b9b9b" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }] },
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#b8b8b8" }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#fafafa" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#f0ecf9" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#dfe9f0" }] },
];
