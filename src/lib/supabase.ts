import AsyncStorage from "@react-native-async-storage/async-storage";
import { File } from "expo-file-system";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

export const GEM_PHOTOS_BUCKET = "gem-photos";

type GemRow = {
  id: string;
  title: string;
  description: string;
  location_label: string | null;
  latitude: number;
  longitude: number;
  address: string | null;
  tags: string[];
  photo_path: string | null;
  author_id: string | null;
  username: string | null;
  created_at: string;
};

type ProfileRow = {
  id: string;
  username: string;
  avatar_path: string | null;
  created_at: string;
};

export type VisibleGemRow = Omit<GemRow, "photo_path" | "username"> & {
  username: string | null;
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
  username?: string | null;
  created_at?: string;
};

export type GemUpdate = Partial<
  Pick<
    GemInsert,
    | "title"
    | "description"
    | "location_label"
    | "latitude"
    | "longitude"
    | "address"
    | "tags"
    | "photo_path"
  >
>;

interface Database {
  public: {
    Tables: {
      gems: {
        Row: GemRow;
        Insert: GemInsert;
        Update: Partial<GemInsert>;
        Relationships: [];
      };
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          username: string;
          avatar_path?: string | null;
          created_at?: string;
        };
        Update: Partial<{
          username: string;
          avatar_path: string | null;
          created_at: string;
        }>;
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

export async function getOrCreateProfile(defaultUsername: string) {
  const { supabase, userId } = await getOrCreateAnonymousUser();
  const { data: existingProfile, error: profileReadError } = await supabase
    .from("profiles")
    .select("id, username, avatar_path, created_at")
    .eq("id", userId)
    .maybeSingle();

  if (profileReadError) throw profileReadError;
  if (existingProfile) return { supabase, userId, profile: existingProfile };

  const { data: profile, error: profileInsertError } = await supabase
    .from("profiles")
    .insert({
      id: userId,
      username: defaultUsername,
      created_at: new Date().toISOString(),
    })
    .select("id, username, avatar_path, created_at")
    .single();

  if (profileInsertError) throw profileInsertError;
  if (!profile) throw new Error("Supabase did not return the saved profile.");

  return { supabase, userId, profile };
}

export async function uploadGemPhotoToSupabase(uri: string, gemId: string): Promise<string> {
  const { supabase, userId } = await getOrCreateAnonymousUser();
  const localFile = new File(uri);
  const sourceName = uri.split(/[?#]/, 1)[0].split("/").pop() ?? "";
  const extension = /\.([a-z0-9]+)$/i.exec(sourceName)?.[1]?.toLowerCase() ?? "jpg";
  const contentType = extension === "jpg" ? "image/jpeg" : `image/${extension}`;
  const path = `${userId}/${gemId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { error } = await supabase.storage
    .from(GEM_PHOTOS_BUCKET)
    .upload(path, await localFile.arrayBuffer(), { contentType, upsert: false });

  if (error) throw error;
  return path;
}

export async function getGemPhotoUrl(path: string): Promise<string> {
  const { supabase } = await getOrCreateAnonymousUser();
  const { data, error } = await supabase.storage
    .from(GEM_PHOTOS_BUCKET)
    .createSignedUrl(path, 60 * 60 * 24);

  if (error) throw error;
  return data.signedUrl;
}

export async function removeGemPhotoFromSupabase(path: string): Promise<void> {
  const { supabase } = await getOrCreateAnonymousUser();
  const { error } = await supabase.storage.from(GEM_PHOTOS_BUCKET).remove([path]);
  if (error) throw error;
}

export async function updateSupabaseGemRow(id: string, values: GemUpdate): Promise<void> {
  const { supabase, userId } = await getOrCreateAnonymousUser();
  const { data, error } = await supabase
    .from("gems")
    .update(values)
    .eq("id", id)
    .eq("author_id", userId)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error("Gem wasn't updated. Confirm that you own it and try again.");
}

export async function deleteSupabaseGemRow(id: string): Promise<void> {
  const { supabase, userId } = await getOrCreateAnonymousUser();
  const { data, error } = await supabase
    .from("gems")
    .delete()
    .eq("id", id)
    .eq("author_id", userId)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error("Gem wasn't deleted. Confirm that you own it and try again.");
}
