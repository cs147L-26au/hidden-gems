import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { useAuth } from "@/context/AuthContext";
import { useGems } from "@/context/GemsContext";
import { buildNotifications } from "@/lib/notifications";
import type { Notification } from "@/lib/notifications";

const STORAGE_KEY = "hidden-gems:notifications-seen-at";

interface NotificationsContextValue {
  notifications: Notification[];
  /** When the user last looked, in ms; null until that has loaded. */
  seenAt: number | null;
  unreadCount: number;
  markSeen: () => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

/** Shared at the root so the tab bar's dot and the Notifications tab agree. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { gems } = useGems();
  const { session, profile } = useAuth();
  const [seenAt, setSeenAt] = useState<number | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => setSeenAt(Number(raw) || 0))
      .catch(() => setSeenAt(0));
  }, []);

  const markSeen = useCallback(() => {
    const now = Date.now();
    setSeenAt(now);
    AsyncStorage.setItem(STORAGE_KEY, String(now)).catch(() => {
      // The dot just comes back next launch.
    });
  }, []);

  const notifications = useMemo(
    () => buildNotifications(gems, session?.user.id, profile?.username),
    [gems, session?.user.id, profile?.username]
  );
  const unreadCount =
    seenAt === null ? 0 : notifications.filter((item) => Date.parse(item.createdAt) > seenAt).length;

  const value = useMemo(
    () => ({ notifications, seenAt, unreadCount, markSeen }),
    [notifications, seenAt, unreadCount, markSeen]
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error("useNotifications must be used within a NotificationsProvider");
  return ctx;
}
