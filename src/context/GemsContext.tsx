import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { Coordinates, Gem } from "@/data/types";
import { useAuth } from "@/context/AuthContext";
import { currentMediaUri } from "@/lib/gemMedia";
import { errorMessage, mapVisibleGem } from "@/lib/gemAccess";
import {
  generateGemPreview,
  getAuthenticatedUser,
  getGemPhotoUrl,
  getGemPreviewUrls,
  getGemVoiceMemoUrl,
} from "@/lib/supabase";
import { useLocation } from "@/hooks/useLocation";

const STORAGE_KEY = "hidden-gems:created-gems";

interface SavedGems {
  created: Gem[];
}

interface GemsContextValue {
  /** Locally saved gems and currently accessible Supabase gems. */
  gems: Gem[];
  getGem: (id: string) => Gem | undefined;
  addGem: (gem: Gem) => Promise<void>;
  /** Replaces the gem with the same id. */
  updateGem: (gem: Gem) => void;
  deleteGem: (id: string) => void;
  refreshRemoteGems: (expireNearby?: boolean) => Promise<void>;
  markRemoteGemCollected: (id: string) => void;
  remoteReadError: string | null;
}

const GemsContext = createContext<GemsContextValue | null>(null);

function withCurrentPhoto(gem: Gem): Gem {
  return {
    ...gem,
    photoUrl: currentMediaUri(gem.photoUrl),
    previewPhotoUrl: currentMediaUri(gem.previewPhotoUrl),
    voiceMemo: gem.voiceMemo && {
      ...gem.voiceMemo,
      uri: currentMediaUri(gem.voiceMemo.uri) ?? gem.voiceMemo.uri,
    },
    replies: gem.replies.map((reply) => ({
      ...reply,
      photoUrl: currentMediaUri(reply.photoUrl),
    })),
  };
}

function sameCoordinates(a: Coordinates | null, b: Coordinates | null): boolean {
  return a === b || (
    a !== null &&
    b !== null &&
    a.latitude === b.latitude &&
    a.longitude === b.longitude
  );
}

function uniqueGemsById(gems: Gem[]): Gem[] {
  const unique = new Map<string, Gem>();
  for (const gem of gems) unique.set(gem.id, gem);
  return [...unique.values()];
}

/**
 * Every gem on the map, the Chest, and the gem screen comes from here, so
 * posting, editing or deleting one shows up everywhere right away. Local
 * changes and device-only media are persisted; Supabase rows are refreshed
 * against the current location.
 */
export function GemsProvider({ children }: { children: ReactNode }) {
  const { coords } = useLocation();
  const { session, profile } = useAuth();
  const [saved, setSaved] = useState<SavedGems>({ created: [] });
  const [remoteGems, setRemoteGems] = useState<Gem[]>([]);
  const [remoteSnapshotUserId, setRemoteSnapshotUserId] = useState<string | null>(null);
  const [remoteReadError, setRemoteReadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const savedRef = useRef(saved);
  const loadedRef = useRef(false);
  const coordsRef = useRef(coords);
  const remoteRequestRef = useRef(0);
  const loadWaitersRef = useRef<Array<() => void>>([]);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  // Only save after a real change, so a failed load never erases what's stored.
  const changedRef = useRef(false);
  coordsRef.current = coords;

  const refreshRemoteGems = useCallback(async (expireNearby = false) => {
    const requestId = ++remoteRequestRef.current;
    const requestCoords = coordsRef.current;

    if (expireNearby) {
      setRemoteGems((previous) =>
        previous.filter((gem) => gem.supabaseAccess?.isOwner || gem.supabaseAccess?.isCollected)
      );
    }
    setRemoteReadError(null);

    try {
      const { supabase, userId } = await getAuthenticatedUser();
      const { data, error } = await supabase.rpc("get_visible_gems", {
        p_latitude: requestCoords?.latitude ?? null,
        p_longitude: requestCoords?.longitude ?? null,
      });
      if (error) throw error;
      if (
        requestId !== remoteRequestRef.current ||
        !sameCoordinates(requestCoords, coordsRef.current)
      ) {
        return;
      }

      const rows = data ?? [];
      const photoPaths = new Map<string, string>();
      const previewPaths = new Map<string, string>();
      const photoAccessibleIds = rows
        .filter((row) => row.is_owner || row.is_collected)
        .map((row) => row.id);
      if (photoAccessibleIds.length > 0) {
        const { data: photoRows, error: photoError } = await supabase
          .from("gems")
          .select("id, photo_path, preview_photo_path")
          .in("id", photoAccessibleIds);
        if (photoError) throw photoError;
        for (const photo of photoRows ?? []) {
          if (photo.photo_path) photoPaths.set(photo.id, photo.photo_path);
          if (photo.preview_photo_path) previewPaths.set(photo.id, photo.preview_photo_path);
        }
      }

      const missingOwnedPreviews = rows.filter(
        (row) => row.is_owner && photoPaths.has(row.id) && !previewPaths.has(row.id)
      );
      for (const row of missingOwnedPreviews) {
        try {
          previewPaths.set(row.id, await generateGemPreview(row.id));
        } catch (error) {
          console.warn(`Couldn't prepare a preview for gem ${row.id}`, error);
        }
      }

      const photos = await Promise.all(
        [...photoPaths].map(async ([id, path]) => [id, await getGemPhotoUrl(path)] as const)
      );
      const previewUrls = new Map<string, string>();
      for (let index = 0; index < rows.length; index += 50) {
        try {
          const urls = await getGemPreviewUrls(
            rows.slice(index, index + 50).map((row) => row.id),
            requestCoords
          );
          for (const [id, url] of Object.entries(urls)) previewUrls.set(id, url);
        } catch (error) {
          console.warn("Couldn't load blurred gem photo previews", error);
          break;
        }
      }
      const voiceMemos = await Promise.all(
        rows.flatMap((row) => {
          const path = row.voice_memo_path;
          if (!path) return [];
          return [
            getGemVoiceMemoUrl(path).then((uri) => [
              row.id,
              { uri, durationSec: row.voice_memo_duration_sec ?? 0, path },
            ] as const),
          ];
        })
      );
      if (
        requestId !== remoteRequestRef.current ||
        !sameCoordinates(requestCoords, coordsRef.current)
      ) {
        return;
      }
      const photoUrls = new Map(photos);
      const voiceMemoById = new Map(voiceMemos);
      setRemoteGems(
        uniqueGemsById(
          rows.map((row) =>
            mapVisibleGem(
              row,
              userId,
              photoPaths.get(row.id),
              photoUrls.get(row.id),
              previewPaths.get(row.id),
              previewUrls.get(row.id),
              voiceMemoById.get(row.id)
            )
          )
        )
      );
      setRemoteSnapshotUserId(userId);
      setRemoteReadError(null);
    } catch (error) {
      if (
        requestId === remoteRequestRef.current &&
        sameCoordinates(requestCoords, coordsRef.current)
      ) {
        setRemoteReadError(errorMessage(error));
      }
    }
  }, []);

  const markRemoteGemCollected = useCallback((id: string) => {
    setRemoteGems((previous) =>
      previous.map((gem) =>
        gem.id === id && gem.source === "supabase"
          ? {
              ...gem,
              supabaseAccess: {
                isOwner: gem.supabaseAccess?.isOwner ?? false,
                isCollected: true,
              },
            }
          : gem
      )
    );
  }, []);

  useEffect(() => {
    if (
      !session ||
      session.user.is_anonymous ||
      profile?.id !== session.user.id
    ) {
      remoteRequestRef.current++;
      setRemoteGems([]);
      setRemoteSnapshotUserId(null);
      setRemoteReadError(null);
      return;
    }
    void refreshRemoteGems(true);
  }, [coords, profile?.id, refreshRemoteGems, session?.user.id, session?.user.is_anonymous]);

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
    });
    writeQueueRef.current = write.catch(() => undefined);
    return write;
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const rawCreated = await AsyncStorage.getItem(STORAGE_KEY);
        const parsedCreated = rawCreated
          ? (JSON.parse(rawCreated) as Gem[]).map(withCurrentPhoto)
          : [];
        const created = uniqueGemsById(parsedCreated);
        if (created.length < parsedCreated.length) changedRef.current = true;
        // Merge, in case something changed before the saved gems loaded.
        const mergedCreated = uniqueGemsById([...created, ...savedRef.current.created]);
        if (mergedCreated.length < created.length + savedRef.current.created.length) {
          changedRef.current = true;
        }
        const merged: SavedGems = { created: mergedCreated };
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
    if (gem.source === "supabase") {
      setRemoteGems((previous) => [gem, ...previous.filter((other) => other.id !== gem.id)]);
    }
  }, [persistSaved, waitForLoad]);

  const updateGem = useCallback(
    (gem: Gem) => {
      if (gem.source === "supabase") {
        setRemoteGems((previous) =>
          previous.map((other) => (other.id === gem.id ? gem : other))
        );
        if (savedRef.current.created.some((other) => other.id === gem.id)) {
          change((prev) => ({
            ...prev,
            created: prev.created.map((other) => (other.id === gem.id ? gem : other)),
          }));
        }
        return;
      }
      change((prev) => ({
        ...prev,
        created: prev.created.map((other) => (other.id === gem.id ? gem : other)),
      }));
    },
    [change]
  );

  const deleteGem = useCallback(
    (id: string) => {
      remoteRequestRef.current++;
      setRemoteGems((previous) => previous.filter((gem) => gem.id !== id));
      change((prev) => ({
        ...prev,
        created: prev.created.filter((gem) => gem.id !== id),
      }));
    },
    [change]
  );

  const gems = useMemo(() => {
    const remoteIds = new Set(remoteGems.map((gem) => gem.id));
    const mergedRemoteGems = uniqueGemsById(remoteGems.map((gem) => {
      const cached = saved.created.find((other) => other.id === gem.id);
      return cached
        ? {
            ...cached,
            ...gem,
            song: gem.song ?? (gem.supabaseAccess?.isOwner ? cached.song : undefined),
            voiceMemo: gem.voiceMemo ?? (gem.supabaseAccess?.isOwner ? cached.voiceMemo : undefined),
            replies: cached.replies,
          }
        : gem;
    }));
    const savedOnlyGems = uniqueGemsById(
      saved.created.filter(
        (gem) =>
          !remoteIds.has(gem.id) &&
          (
            gem.source !== "supabase" ||
            (gem.ownerId === session?.user.id && remoteSnapshotUserId !== session?.user.id)
          )
      )
    );
    return [...savedOnlyGems, ...mergedRemoteGems];
  }, [saved, remoteGems, remoteSnapshotUserId, session?.user.id]);
  const getGem = useCallback((id: string) => gems.find((gem) => gem.id === id), [gems]);

  const value = useMemo(
    () => ({
      gems,
      getGem,
      addGem,
      updateGem,
      deleteGem,
      refreshRemoteGems,
      markRemoteGemCollected,
      remoteReadError,
    }),
    [
      gems,
      getGem,
      addGem,
      updateGem,
      deleteGem,
      refreshRemoteGems,
      markRemoteGemCollected,
      remoteReadError,
    ]
  );

  return <GemsContext.Provider value={value}>{children}</GemsContext.Provider>;
}

export function useGems(): GemsContextValue {
  const ctx = useContext(GemsContext);
  if (!ctx) throw new Error("useGems must be used within a GemsProvider");
  return ctx;
}
