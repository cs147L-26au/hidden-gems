import * as Location from "expo-location";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { AppState, Linking } from "react-native";

import type { Coordinates } from "@/data/types";
import {
  DEV_LOCATION_OVERRIDE_COORDS,
  DEV_LOCATION_OVERRIDE_ENABLED,
} from "@/lib/devLocationOverride";

/**
 * - checking: reading the current permission (no prompt shown)
 * - undetermined: never asked; browse only until the user opts in
 * - denied: user said no; browse only
 * - locating: allowed, but no fix yet
 * - ready: live coords available
 * - unavailable: allowed, but the device couldn't provide a position
 */
export type LocationStatus =
  | "checking"
  | "undetermined"
  | "denied"
  | "locating"
  | "ready"
  | "unavailable";

type Permission = "checking" | "undetermined" | "granted" | "denied";

interface LocationContextValue {
  status: LocationStatus;
  /** Live coordinates; null until the first fix and whenever permission is missing. */
  coords: Coordinates | null;
  /** Shows the system foreground prompt, or opens Settings if iOS won't ask again. */
  requestPermission: () => Promise<void>;
}

const LocationContext = createContext<LocationContextValue | null>(null);

/**
 * One app-wide foreground location watcher. It never prompts on its own:
 * the first-launch intro (or the map's "Turn on location" button) calls
 * requestPermission. Permission is re-read whenever the app returns to the
 * foreground, so enabling it in Settings takes effect without a relaunch.
 */
export function LocationProvider({ children }: { children: ReactNode }) {
  const [permission, setPermission] = useState<Permission>(
    DEV_LOCATION_OVERRIDE_ENABLED ? "granted" : "checking"
  );
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [coords, setCoords] = useState<Coordinates | null>(
    DEV_LOCATION_OVERRIDE_ENABLED ? DEV_LOCATION_OVERRIDE_COORDS : null
  );
  const [failed, setFailed] = useState(false);

  const applyPermission = useCallback((res: Location.LocationPermissionResponse) => {
    setCanAskAgain(res.canAskAgain);
    setPermission(
      res.status === "granted" ? "granted" : res.status === "denied" ? "denied" : "undetermined"
    );
  }, []);

  const refreshPermission = useCallback(() => {
    if (DEV_LOCATION_OVERRIDE_ENABLED) return;
    void Location.getForegroundPermissionsAsync()
      .then(applyPermission)
      .catch(() => setPermission("denied"));
  }, [applyPermission]);

  useEffect(() => {
    refreshPermission();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshPermission();
    });
    return () => sub.remove();
  }, [refreshPermission]);

  const requestPermission = useCallback(async () => {
    if (DEV_LOCATION_OVERRIDE_ENABLED) return;
    if (permission === "denied" && !canAskAgain) {
      await Linking.openSettings();
      return;
    }
    try {
      applyPermission(await Location.requestForegroundPermissionsAsync());
    } catch {
      setPermission("denied");
    }
  }, [permission, canAskAgain, applyPermission]);

  useEffect(() => {
    if (DEV_LOCATION_OVERRIDE_ENABLED || permission !== "granted") return;

    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;

    void (async () => {
      try {
        const sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.Balanced, distanceInterval: 5 },
          (update) => {
            setFailed(false);
            setCoords({ latitude: update.coords.latitude, longitude: update.coords.longitude });
          }
        );
        if (cancelled) sub.remove();
        else subscription = sub;
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [permission]);

  let status: LocationStatus;
  if (permission === "checking") status = "checking";
  else if (permission === "undetermined") status = "undetermined";
  else if (permission === "denied") status = "denied";
  else if (coords) status = "ready";
  else status = failed ? "unavailable" : "locating";

  // Never expose a stale fix once permission is gone.
  const liveCoords = permission === "granted" ? coords : null;

  const value = useMemo(
    () => ({ status, coords: liveCoords, requestPermission }),
    [status, liveCoords, requestPermission]
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocation(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocation must be used within a LocationProvider");
  return ctx;
}
