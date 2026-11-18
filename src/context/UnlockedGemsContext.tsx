import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

const STORAGE_KEY = "hidden-gems:unlocked-gem-ids";

interface UnlockedGemsContextValue {
  /** Undefined until the persisted set has loaded from disk. */
  unlockedIds: Set<string> | undefined;
  isUnlocked: (gemId: string) => boolean;
  unlock: (gemId: string) => void;
}

const UnlockedGemsContext = createContext<UnlockedGemsContextValue | null>(null);

/**
 * Shared at the app root so the map/feed and the gem detail screen read
 * and write the *same* state: collecting a gem updates its marker and
 * feed card immediately, without needing to leave the gem screen or
 * restart the app.
 */
export function UnlockedGemsProvider({ children }: { children: ReactNode }) {
  const [unlockedIds, setUnlockedIds] = useState<Set<string> | undefined>(undefined);

  useEffect(() => {
    void (async () => {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      setUnlockedIds(new Set(raw ? (JSON.parse(raw) as string[]) : []));
    })();
  }, []);

  const unlock = useCallback((gemId: string) => {
    setUnlockedIds((prev) => {
      const next = new Set(prev);
      next.add(gemId);
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
      return next;
    });
  }, []);

  const isUnlocked = useCallback(
    (gemId: string) => unlockedIds?.has(gemId) ?? false,
    [unlockedIds]
  );

  const value = useMemo(
    () => ({ unlockedIds, isUnlocked, unlock }),
    [unlockedIds, isUnlocked, unlock]
  );

  return <UnlockedGemsContext.Provider value={value}>{children}</UnlockedGemsContext.Provider>;
}

export function useUnlockedGems(): UnlockedGemsContextValue {
  const ctx = useContext(UnlockedGemsContext);
  if (!ctx) {
    throw new Error("useUnlockedGems must be used within an UnlockedGemsProvider");
  }
  return ctx;
}
