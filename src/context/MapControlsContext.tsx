import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { Gem } from "@/data/types";
import { isOwnGem } from "@/lib/currentUser";

interface FocusRequest {
  gemId: string;
  /** Changes on every request so asking for the same gem twice still fires. */
  requestId: number;
}

interface MapControlsContextValue {
  /**
   * "Show collected gems": everything already in the Chest — friends' gems
   * you've collected and your own posts. Off by default, so the map and
   * slider lead with gems still waiting to be found.
   */
  showCollected: boolean;
  setShowCollected: (value: boolean) => void;
  /** Applies the switch; used by the map markers and the slider alike. */
  isHiddenByFilter: (gem: Gem, isCollected: (id: string) => boolean) => boolean;
  /** Latest "Show on Map" request (e.g. from the Chest); the Map screen consumes it. */
  focusRequest: FocusRequest | null;
  requestFocus: (gemId: string) => void;
}

const MapControlsContext = createContext<MapControlsContextValue | null>(null);

export function MapControlsProvider({ children }: { children: ReactNode }) {
  const [showCollected, setShowCollected] = useState(false);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);

  const requestFocus = useCallback((gemId: string) => {
    setFocusRequest((prev) => ({ gemId, requestId: (prev?.requestId ?? 0) + 1 }));
  }, []);

  const isHiddenByFilter = useCallback(
    (gem: Gem, isCollected: (id: string) => boolean) =>
      !showCollected && (isOwnGem(gem) || isCollected(gem.id)),
    [showCollected]
  );

  const value = useMemo(
    () => ({
      showCollected,
      setShowCollected,
      isHiddenByFilter,
      focusRequest,
      requestFocus,
    }),
    [showCollected, isHiddenByFilter, focusRequest, requestFocus]
  );

  return <MapControlsContext.Provider value={value}>{children}</MapControlsContext.Provider>;
}

export function useMapControls(): MapControlsContextValue {
  const ctx = useContext(MapControlsContext);
  if (!ctx) throw new Error("useMapControls must be used within a MapControlsProvider");
  return ctx;
}
