import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

type GemRow = {
  id: string;
  title: string;
  description: string;
  location_label: string;
  latitude: number;
  longitude: number;
  address: string | null;
  tags: string[];
  photo_path: string | null;
  author_id: string | null;
  created_at: string;
};

export type VisibleGemRow = Omit<GemRow, "photo_path"> & {
  is_owner: boolean;
  is_collected: boolean;
};

type GemInsert = {
  id?: string;
  title: string;
  description: string;
  location_label: string;
  latitude: number;
  longitude: number;
  address: string | null;
  tags: string[];
  photo_path: string | null;
  author_id: string;
  created_at?: string;
};

interface Database {
  public: {
    Tables: {
      gems: {
        Row: GemRow;
        Insert: GemInsert;
        Update: Partial<GemInsert>;
        Relationships: [];
      };
      gem_collections: {
        Row: {
          user_id: string;
          gem_id: string;
          collected_at: string;
        };
        Insert: {
          user_id: string;
          gem_id: string;
          collected_at?: string;
        };
        Update: Partial<{
          user_id: string;
          gem_id: string;
          collected_at: string;
        }>;
        Relationships: [];
      };
    };
    Views: {};
    Functions: {
      get_visible_gems: {
        Args: {
          p_latitude: number | null;
          p_longitude: number | null;
        };
        Returns: VisibleGemRow[];
      };
      collect_gem: {
        Args: {
          p_gem_id: string;
          p_latitude: number;
          p_longitude: number;
        };
        Returns: boolean;
      };
    };
    Enums: {};
    CompositeTypes: {};
  };
}

let publishingClient: SupabaseClient<Database> | null = null;

/** False without a .env file; gems can then only be saved on this device. */
export const IS_SUPABASE_CONFIGURED = !!(
  process.env.EXPO_PUBLIC_SUPABASE_URL && process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

function getSupabaseConfig() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error("Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  }

  return { url, publishableKey };
}

export function createPublishingSupabaseClient() {
  if (!publishingClient) {
    const { url, publishableKey } = getSupabaseConfig();
    publishingClient = createClient<Database>(url, publishableKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return publishingClient;
}

export async function getOrCreateAnonymousUser() {
  const supabase = createPublishingSupabaseClient();
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (sessionData.session) return { supabase, userId: sessionData.session.user.id };

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  if (!data.user || !data.session) throw new Error("Supabase did not return an anonymous session.");

  return { supabase, userId: data.user.id };
}
