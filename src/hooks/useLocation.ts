// The watcher lives in one app-wide provider so the map, Chest and gem
// screen share a single fix and permission state.
export { useLocation } from "@/context/LocationContext";
export type { LocationStatus } from "@/context/LocationContext";
