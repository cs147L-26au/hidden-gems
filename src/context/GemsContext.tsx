import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { SEED_GEMS } from "@/data/seedGems";
import type { Gem } from "@/data/types";
import { currentMediaUri } from "@/lib/gemMedia";

const STORAGE_KEY = "hidden-gems:created-gems";
const SAMPLE_CHANGES_KEY = "hidden-gems:sample-gem-changes";

/** Sample gems are part of the code, so edits are saved separately. null means deleted. */
type SampleChanges = Record<string, Gem | null>;

interface SavedGems {
  created: Gem[];
  sampleChanges: SampleChanges;
}

interface GemsContextValue {
  /** Gems the user posted (newest first), then the sample gems. */
  gems: Gem[];
  getGem: (id: string) => Gem | undefined;
  addGem: (gem: Gem) => Promise<void>;
  /** Replaces the gem with the same id. */
  updateGem: (gem: Gem) => void;
  deleteGem: (id: string) => void;
}

const GemsContext = createContext<GemsContextValue | null>(null);

function withCurrentPhoto(gem: Gem): Gem {
  return {
    ...gem,
    photoUrl: currentMediaUri(gem.photoUrl),
    replies: gem.replies.map((reply) => ({
      ...reply,
      photoUrl: currentMediaUri(reply.photoUrl),
    })),
  };
}

const isSample = (id: string) => SEED_GEMS.some((gem) => gem.id === id);

/**
 * Every gem on the map, the Chest, and the gem screen comes from here, so
 * posting, editing or deleting one shows up everywhere right away. Local
 * changes are persisted on the device.
 */
export function GemsProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<SavedGems>({ created: [], sampleChanges: {} });
  const [loaded, setLoaded] = useState(false);
  const savedRef = useRef(saved);
  const loadedRef = useRef(false);
  const loadWaitersRef = useRef<Array<() => void>>([]);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  // Only save after a real change, so a failed load never erases what's stored.
  const changedRef = useRef(false);

  const waitForLoad = useCallback(
    () =>
      loadedRef.current
        ? Promise.resolve()
        : new Promise<void>((resolve) => loadWaitersRef.current.push(resolve)),
    []
  );

  const persistSaved = useCallback((snapshot: SavedGems) => {
    const write = writeQueueRef.current.then(async () => {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot.created));
      await AsyncStorage.setItem(SAMPLE_CHANGES_KEY, JSON.stringify(snapshot.sampleChanges));
    });
    writeQueueRef.current = write.catch(() => undefined);
    return write;
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const [rawCreated, rawChanges] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          AsyncStorage.getItem(SAMPLE_CHANGES_KEY),
        ]);
        const created = rawCreated ? (JSON.parse(rawCreated) as Gem[]).map(withCurrentPhoto) : [];
        const sampleChanges: SampleChanges = {};
        for (const [id, gem] of Object.entries(rawChanges ? (JSON.parse(rawChanges) as SampleChanges) : {})) {
          sampleChanges[id] = gem && withCurrentPhoto(gem);
        }
        // Merge, in case something changed before the saved gems loaded.
        const merged: SavedGems = {
          created: [...savedRef.current.created, ...created],
          sampleChanges: { ...sampleChanges, ...savedRef.current.sampleChanges },
        };
        savedRef.current = merged;
        setSaved(merged);
      } catch {
        // A corrupt entry shouldn't take the map down; start fresh.
      }
      loadedRef.current = true;
      setLoaded(true);
      loadWaitersRef.current.splice(0).forEach((resolve) => resolve());
    })();
  }, []);

  useEffect(() => {
    if (!loaded || !changedRef.current || saved !== savedRef.current) return;
    void persistSaved(saved).catch((error: unknown) => console.warn("Couldn't save gems", error));
  }, [saved, loaded, persistSaved]);

  const change = useCallback((apply: (prev: SavedGems) => SavedGems) => {
    changedRef.current = true;
    const next = apply(savedRef.current);
    savedRef.current = next;
    setSaved(next);
  }, []);

  const addGem = useCallback(async (gem: Gem) => {
    await waitForLoad();
    const previous = savedRef.current;
    const alreadyAdded = previous.created.some((other) => other.id === gem.id);
    const next: SavedGems = {
      ...previous,
      created: alreadyAdded
        ? previous.created.map((other) => (other.id === gem.id ? gem : other))
        : [gem, ...previous.created],
    };
    changedRef.current = true;
    savedRef.current = next;
    setSaved(next);
    await persistSaved(next);
  }, [persistSaved, waitForLoad]);

  const updateGem = useCallback(
    (gem: Gem) =>
      change((prev) =>
        isSample(gem.id)
          ? { ...prev, sampleChanges: { ...prev.sampleChanges, [gem.id]: gem } }
          : { ...prev, created: prev.created.map((other) => (other.id === gem.id ? gem : other)) }
      ),
    [change]
  );

  const deleteGem = useCallback(
    (id: string) =>
      change((prev) =>
        isSample(id)
          ? { ...prev, sampleChanges: { ...prev.sampleChanges, [id]: null } }
          : { ...prev, created: prev.created.filter((gem) => gem.id !== id) }
      ),
    [change]
  );

  const gems = useMemo(() => {
    const samples = SEED_GEMS.map((gem) =>
      gem.id in saved.sampleChanges ? saved.sampleChanges[gem.id] : gem
    ).filter((gem): gem is Gem => !!gem);
    return [...saved.created, ...samples];
  }, [saved]);
  const getGem = useCallback((id: string) => gems.find((gem) => gem.id === id), [gems]);

  const value = useMemo(
    () => ({ gems, getGem, addGem, updateGem, deleteGem }),
    [gems, getGem, addGem, updateGem, deleteGem]
  );

  return <GemsContext.Provider value={value}>{children}</GemsContext.Provider>;
}

export function useGems(): GemsContextValue {
  const ctx = useContext(GemsContext);
  if (!ctx) throw new Error("useGems must be used within a GemsProvider");
  return ctx;
}
