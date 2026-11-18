import type { LocationStatus } from "@/hooks/useLocation";

/** Short status shown on the map whenever live location isn't driving things. */
export function mapLocationMessage(status: LocationStatus): string | null {
  switch (status) {
    case "checking":
    case "ready":
      return null;
    case "undetermined":
      return "Location is off. Turn it on to see where you are and collect nearby gems.";
    case "locating":
      return "Finding your location…";
    case "unavailable":
      return "Can't find your location right now. Gems stay uncollected until we do.";
    case "denied":
      return "Location is off. You can browse, but you need it to collect gems.";
  }
}

/** Short reason the Collect button is disabled, when it's a location problem. */
export function collectBlockedMessage(status: LocationStatus): string | null {
  switch (status) {
    case "checking":
    case "locating":
      return "Finding your location…";
    case "unavailable":
      return "Can't find your location right now.";
    case "undetermined":
    case "denied":
      return "Turn on location to collect.";
    case "ready":
      return null;
  }
}
