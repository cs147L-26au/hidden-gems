import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { Coordinates, Gem } from "@/data/types";
import { isOwnGem } from "@/lib/currentUser";
import { distanceMeters, METERS_PER_MILE } from "@/lib/distance";

export type SortOrder = "distance" | "recent";

export interface GemFilters {
  /** A gem matches if it has any of these; empty means any tags. */
  tags: string[];
  /** Null means any distance. */
  radiusMiles: number | null;
}

export const NO_FILTERS: GemFilters = { tags: [], radiusMiles: null };

interface FocusRequest {
  gemId: string;
  /** Changes on every request so asking for the same gem twice still fires. */
  requestId: number;
}

interface MapControlsContextValue {
  /**
   * "Show collected gems": everything already in the Chest — friends' gems
   * you've collected and your own posts. On by default so the map and slider
   * show all gems; turn it off to focus on gems still waiting to be found.
   */
  showCollected: boolean;
  setShowCollected: (value: boolean) => void;
  filters: GemFilters;
  setFilters: (filters: GemFilters) => void;
  sortOrder: SortOrder;
  setSortOrder: (order: SortOrder) => void;
  /** Applies the switch and filters; used by the map markers and the slider alike. */
  isHiddenByFilter: (gem: Gem, isCollected: (id: string) => boolean, userCoords: Coordinates | null) => boolean;
  /** Latest "Show on Map" request (e.g. from the Chest); the Map screen consumes it. */
  focusRequest: FocusRequest | null;
  requestFocus: (gemId: string) => void;
}

const MapControlsContext = createContext<MapControlsContextValue | null>(null);

export function MapControlsProvider({ children }: { children: ReactNode }) {
  const [showCollected, setShowCollected] = useState(true);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);

  const requestFocus = useCallback((gemId: string) => {
    setFocusRequest((prev) => ({ gemId, requestId: (prev?.requestId ?? 0) + 1 }));
  }, []);

  const [filters, setFilters] = useState<GemFilters>(NO_FILTERS);
  const [sortOrder, setSortOrder] = useState<SortOrder>("distance");

  const isHiddenByFilter = useCallback(
    (gem: Gem, isCollected: (id: string) => boolean, userCoords: Coordinates | null) => {
      if (!showCollected && (isOwnGem(gem) || isCollected(gem.id))) return true;
      if (filters.tags.length > 0 && !gem.tags.some((tag) => filters.tags.includes(tag))) return true;
      // Without a location there's nothing to measure from, so the radius waits.
      if (filters.radiusMiles === null || !userCoords) return false;
      return distanceMeters(userCoords, gem.coords) > filters.radiusMiles * METERS_PER_MILE;
    },
    [showCollected, filters]
  );

  const value = useMemo(
    () => ({
      showCollected,
      setShowCollected,
      filters,
      setFilters,
      sortOrder,
      setSortOrder,
      isHiddenByFilter,
      focusRequest,
      requestFocus,
    }),
    [showCollected, filters, sortOrder, isHiddenByFilter, focusRequest, requestFocus]
  );

  return <MapControlsContext.Provider value={value}>{children}</MapControlsContext.Provider>;
}

export function useMapControls(): MapControlsContextValue {
  const ctx = useContext(MapControlsContext);
  if (!ctx) throw new Error("useMapControls must be used within a MapControlsProvider");
  return ctx;
}
