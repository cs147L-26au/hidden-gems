import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";

import {
  createPublishingSupabaseClient,
  IS_SUPABASE_CONFIGURED,
  type ProfileRow,
} from "@/lib/supabase";

interface AuthContextValue {
  session: Session | null;
  profile: ProfileRow | null;
  loading: boolean;
  profileLoading: boolean;
  profileError: string | null;
  refreshProfile: (userId?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const profileRequestRef = useRef(0);

  useEffect(() => {
    if (!IS_SUPABASE_CONFIGURED) {
      setLoading(false);
      return;
    }

    const supabase = createPublishingSupabaseClient();
    let active = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setProfileError(null);
      setLoading(false);
    });

    void (async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!active) return;
        if (error) {
          setProfileError(error.message);
          setSession(null);
        } else {
          setSession(data.session);
        }
      } catch (error) {
        if (!active) return;
        setProfileError(messageOf(error));
        setSession(null);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async (requestedUserId?: string) => {
    const userId = requestedUserId ?? session?.user.id;
    if (!userId) {
      setProfile(null);
      setProfileError(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    setProfileError(null);
    const requestId = ++profileRequestRef.current;
    try {
      const { data: sessionData, error: sessionError } =
        await createPublishingSupabaseClient().auth.getSession();
      if (sessionError) throw sessionError;
      if (sessionData.session?.user.id !== userId) {
        throw new Error("The signed-in user changed while loading the profile.");
      }
      const { data, error } = await createPublishingSupabaseClient()
        .from("profiles")
        .select("id, username, avatar_path, created_at")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      if (requestId === profileRequestRef.current) setProfile(data);
    } catch (error) {
      if (requestId === profileRequestRef.current) setProfileError(messageOf(error));
      throw error;
    } finally {
      if (requestId === profileRequestRef.current) setProfileLoading(false);
    }
  }, [session?.user.id]);

  useEffect(() => {
    let active = true;
    if (!session) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    setProfileError(null);
    const requestId = ++profileRequestRef.current;
    void (async () => {
      try {
        const { data, error } = await createPublishingSupabaseClient()
          .from("profiles")
          .select("id, username, avatar_path, created_at")
          .eq("id", session.user.id)
          .maybeSingle();
        if (!active || requestId !== profileRequestRef.current) return;
        if (error) throw error;
        setProfile(data);
      } catch (error) {
        if (!active || requestId !== profileRequestRef.current) return;
        setProfileError(messageOf(error));
      } finally {
        if (active && requestId === profileRequestRef.current) setProfileLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [session]);

  const value = useMemo(
    () => ({
      session,
      profile,
      loading,
      profileLoading,
      profileError,
      refreshProfile,
    }),
    [session, profile, loading, profileLoading, profileError, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}

