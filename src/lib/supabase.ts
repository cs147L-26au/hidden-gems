import AsyncStorage from "@react-native-async-storage/async-storage";
import { File } from "expo-file-system";
import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Coordinates, Song } from "@/data/types";

export const GEM_PHOTOS_BUCKET = "gem-photos";
export const GEM_AUDIO_BUCKET = "gem-audio";
export const PROFILE_AVATARS_BUCKET = "profile-avatars";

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
  preview_photo_path: string | null;
  song: Song | null;
  voice_memo_path: string | null;
  voice_memo_duration_sec: number | null;
  author_id: string | null;
  username: string | null;
  created_at: string;
};

export type ProfileRow = {
  id: string;
  username: string;
  avatar_path: string | null;
  created_at: string;
};

export type VisibleGemRow = Omit<
  GemRow,
  "photo_path" | "preview_photo_path" | "username"
> & {
  username: string | null;
  avatar_path: string | null;
  song: Song | null;
  voice_memo_path: string | null;
  voice_memo_duration_sec: number | null;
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
  preview_photo_path?: string | null;
  song?: Song | null;
  voice_memo_path?: string | null;
  voice_memo_duration_sec?: number | null;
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
    | "preview_photo_path"
    | "song"
    | "voice_memo_path"
    | "voice_memo_duration_sec"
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

/** False without Supabase config; account access and remote data are unavailable. */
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

export async function getAuthenticatedUser() {
  const supabase = createPublishingSupabaseClient();
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session || sessionData.session.user.is_anonymous) {
    throw new Error("Sign in to use this feature.");
  }
  return {
    supabase,
    userId: sessionData.session.user.id,
    user: sessionData.session.user,
  };
}

export async function getAuthenticatedProfile() {
  const { supabase, userId, user } = await getAuthenticatedUser();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, username, avatar_path, created_at")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  if (!profile) throw new Error("Your profile is missing. Sign in again or finish setting it up.");
  return { supabase, userId, user, profile };
}

export function getProfileAvatarUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  const { data } = createPublishingSupabaseClient()
    .storage
    .from(PROFILE_AVATARS_BUCKET)
    .getPublicUrl(path);
  return data.publicUrl;
}

export async function saveProfileForCurrentUser(
  userId: string,
  username: string,
  avatarPath: string | null
) {
  const supabase = createPublishingSupabaseClient();
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session || sessionData.session.user.id !== userId) {
    throw new Error("The signed-in user changed. Sign in again and retry.");
  }

  const { data: existingProfile, error: readError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();
  if (readError) throw readError;

  const save = existingProfile
    ? supabase
        .from("profiles")
        .update({ username, avatar_path: avatarPath })
        .eq("id", userId)
    : supabase.from("profiles").insert({
        id: userId,
        username,
        avatar_path: avatarPath,
        created_at: new Date().toISOString(),
      });
  const { data, error } = await save
    .select("id, username, avatar_path, created_at")
    .single();

  if (error) throw error;
  return data;
}

export async function uploadProfileAvatarToSupabase(uri: string, userId: string): Promise<string> {
  const supabase = createPublishingSupabaseClient();
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session || sessionData.session.user.id !== userId) {
    throw new Error("The signed-in user changed. Sign in again and retry.");
  }

  const localFile = new File(uri);
  const sourceName = uri.split(/[?#]/, 1)[0].split("/").pop() ?? "";
  const extension = /\.([a-z0-9]+)$/i.exec(sourceName)?.[1]?.toLowerCase() ?? "jpg";
  const contentType = extension === "jpg" || extension === "jpeg"
    ? "image/jpeg"
    : `image/${extension}`;
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { error } = await supabase.storage
    .from(PROFILE_AVATARS_BUCKET)
    .upload(path, await localFile.arrayBuffer(), { contentType, upsert: false });

  if (error) throw error;
  return path;
}

export async function uploadGemVoiceMemoToSupabase(uri: string, gemId: string): Promise<string> {
  const { supabase, userId } = await getAuthenticatedUser();
  const localFile = new File(uri);
  const sourceName = uri.split(/[?#]/, 1)[0].split("/").pop() ?? "";
  const extension = /\.([a-z0-9]+)$/i.exec(sourceName)?.[1]?.toLowerCase() ?? "m4a";
  const contentTypes: Record<string, string> = {
    aac: "audio/aac",
    m4a: "audio/mp4",
    mp3: "audio/mpeg",
    mp4: "audio/mp4",
    ogg: "audio/ogg",
    wav: "audio/wav",
    webm: "audio/webm",
  };
  const contentType = contentTypes[extension];
  if (!contentType) throw new Error("This voice memo format is not supported.");
  const path = `${userId}/${gemId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const bytes = await localFile.arrayBuffer();
  if (bytes.byteLength > 5 * 1024 * 1024) {
    throw new Error("Voice memos must be smaller than 5 MB.");
  }
  const { error } = await supabase.storage
    .from(GEM_AUDIO_BUCKET)
    .upload(path, bytes, { contentType, upsert: false });

  if (error) throw error;
  return path;
}

export async function getGemVoiceMemoUrl(path: string): Promise<string> {
  const { supabase } = await getAuthenticatedUser();
  const { data, error } = await supabase.storage
    .from(GEM_AUDIO_BUCKET)
    .createSignedUrl(path, 60 * 60 * 24);

  if (error) throw error;
  return data.signedUrl;
}

export async function removeGemVoiceMemoFromSupabase(gemId: string, path: string): Promise<void> {
  const { supabase, userId } = await getAuthenticatedUser();
  if (!path.startsWith(`${userId}/${gemId}/`)) {
    throw new Error("You can only remove a voice memo from one of your gems.");
  }
  const { error } = await supabase.storage.from(GEM_AUDIO_BUCKET).remove([path]);
  if (error) throw error;
}

export async function removeProfileAvatarFromSupabase(path: string): Promise<void> {
  const supabase = createPublishingSupabaseClient();
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const userId = sessionData.session?.user.id;
  if (!userId) throw new Error("Sign in to remove a profile photo.");
  if (!path.startsWith(`${userId}/`)) {
    throw new Error("You can only remove your own profile photo.");
  }
  const { error } = await supabase.storage.from(PROFILE_AVATARS_BUCKET).remove([path]);
  if (error) throw error;
}

export async function uploadGemPhotoToSupabase(uri: string, gemId: string): Promise<string> {
  const { supabase, userId } = await getAuthenticatedUser();
  const localFile = new File(uri);
  const sourceName = uri.split(/[?#]/, 1)[0].split("/").pop() ?? "";
  const extension = /\.([a-z0-9]+)$/i.exec(sourceName)?.[1]?.toLowerCase() ?? "jpg";
  const contentType = extension === "jpg" || extension === "jpeg"
    ? "image/jpeg"
    : `image/${extension}`;
  const path = `${userId}/${gemId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const bytes = await localFile.arrayBuffer();
  if (bytes.byteLength > 15 * 1024 * 1024) {
    throw new Error("Choose a photo smaller than 15 MB.");
  }
  const { error } = await supabase.storage
    .from(GEM_PHOTOS_BUCKET)
    .upload(path, bytes, { contentType, upsert: false });

  if (error) throw error;
  return path;
}

export async function getGemPhotoUrl(path: string): Promise<string> {
  const { supabase } = await getAuthenticatedUser();
  const { data, error } = await supabase.storage
    .from(GEM_PHOTOS_BUCKET)
    .createSignedUrl(path, 60 * 60 * 24);

  if (error) throw error;
  return data.signedUrl;
}

export async function generateGemPreview(gemId: string): Promise<string> {
  const { supabase } = await getAuthenticatedUser();
  const { data, error } = await supabase.functions.invoke("gem-previews", {
    body: { action: "generate", gemId },
  });
  if (error) throw error;
  if (!data || typeof data.previewPhotoPath !== "string") {
    throw new Error("The server did not return a blurred photo preview.");
  }
  return data.previewPhotoPath;
}

export async function getGemPreviewUrls(
  gemIds: string[],
  coords: Coordinates | null
): Promise<Record<string, string>> {
  if (gemIds.length === 0) return {};
  const { supabase } = await getAuthenticatedUser();
  const { data, error } = await supabase.functions.invoke("gem-previews", {
    body: {
      action: "signed-urls",
      gemIds,
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
    },
  });
  if (error) throw error;
  if (!data || typeof data.previewUrls !== "object" || data.previewUrls === null) {
    throw new Error("The server did not return blurred photo previews.");
  }
  const previewUrls: Record<string, string> = {};
  for (const [gemId, url] of Object.entries(data.previewUrls)) {
    if (typeof url !== "string") {
      throw new Error("The server returned an invalid blurred photo preview.");
    }
    previewUrls[gemId] = url;
  }
  return previewUrls;
}

export async function removeGemPreviewFromSupabase(
  gemId: string,
  previewPhotoPath: string
): Promise<void> {
  const { supabase } = await getAuthenticatedUser();
  const { error } = await supabase.functions.invoke("gem-previews", {
    body: { action: "remove", gemId, previewPhotoPath },
  });
  if (error) throw error;
}

export async function removeGemPhotoFromSupabase(path: string): Promise<void> {
  const { supabase } = await getAuthenticatedUser();
  const { error } = await supabase.storage.from(GEM_PHOTOS_BUCKET).remove([path]);
  if (error) throw error;
}

export async function updateSupabaseGemRow(id: string, values: GemUpdate): Promise<void> {
  const { supabase, userId } = await getAuthenticatedUser();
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
  const { supabase, userId } = await getAuthenticatedUser();
  const { count, error } = await supabase
    .from("gems")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("author_id", userId);

  if (error) throw error;
  if (count === 0) {
    const { data: remainingGem, error: verificationError } = await supabase
      .from("gems")
      .select("id")
      .eq("id", id)
      .maybeSingle();
    if (verificationError) throw verificationError;
    if (!remainingGem) return;
    throw new Error("Gem wasn't deleted. Confirm that you own it and try again.");
  }
  if (count !== 1) {
    throw new Error("Supabase didn't confirm that exactly one gem was deleted.");
  }
}
