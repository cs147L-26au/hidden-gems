import { createClient } from "npm:@supabase/supabase-js@2";
import { Image } from "npm:imagescript@4.2.1";

const ORIGINAL_BUCKET = "gem-photos";
const PREVIEW_BUCKET = "gem-previews";
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const MAX_SOURCE_PIXELS = 24_000_000;
const PREVIEW_LONG_EDGE = 480;
const SIGNED_URL_SECONDS = 15 * 60;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isUuidArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= 100 && value.every(isUuid);
}

function isNumberOrNull(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGemPhotoPath(path: unknown, userId: string, gemId: string): path is string {
  return typeof path === "string" && path.startsWith(`${userId}/${gemId}/`);
}

async function getPreviewPath(userId: string, gemId: string, photoPath: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(photoPath)
  );
  const fingerprint = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return `${userId}/${gemId}/${fingerprint}.jpg`;
}

function getServiceClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("GEM_PREVIEW_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) {
    throw new HttpError(500, "Gem preview service is not configured.");
  }
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function authenticate(request: Request) {
  const url = Deno.env.get("SUPABASE_URL");
  const apiKey = request.headers.get("apikey");
  const authorization = request.headers.get("authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!url || !apiKey || !token) {
    throw new HttpError(401, "Sign in to use gem photo previews.");
  }

  const userClient = createClient(url, apiKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await userClient.auth.getUser(token);
  if (error || !data.user || data.user.is_anonymous) {
    throw new HttpError(401, "Sign in to use gem photo previews.");
  }

  return { user: data.user, userClient };
}

async function generatePreview(
  service: ReturnType<typeof getServiceClient>,
  userId: string,
  gemId: string
) {
  const { data: gem, error: gemError } = await service
    .from("gems")
    .select("author_id, photo_path, preview_photo_path")
    .eq("id", gemId)
    .maybeSingle();
  if (gemError) throw gemError;
  if (!gem || gem.author_id !== userId) {
    throw new HttpError(404, "Gem not found or you do not own it.");
  }
  if (!gem.photo_path) {
    throw new HttpError(409, "Add a photo to this gem before generating its preview.");
  }
  if (!isGemPhotoPath(gem.photo_path, userId, gemId)) {
    throw new HttpError(403, "The gem photo path is not owned by this account.");
  }
  const previewPath = await getPreviewPath(userId, gemId, gem.photo_path);
  if (gem.preview_photo_path === previewPath) return previewPath;

  const { data: source, error: downloadError } = await service.storage
    .from(ORIGINAL_BUCKET)
    .download(gem.photo_path);
  if (downloadError) throw downloadError;
  if (!source) throw new HttpError(404, "The original gem photo could not be found.");
  if (source.size > MAX_SOURCE_BYTES) {
    throw new HttpError(413, "Choose a photo smaller than 15 MB.");
  }

  let image: Image;
  try {
    image = await Image.decode(new Uint8Array(await source.arrayBuffer()));
  } catch {
    throw new HttpError(415, "This photo format could not be processed. Choose a JPEG, PNG, WebP, or AVIF image.");
  }
  if (image.width * image.height > MAX_SOURCE_PIXELS) {
    throw new HttpError(413, "This photo has too many pixels. Choose a smaller image.");
  }

  const scale = Math.min(1, PREVIEW_LONG_EDGE / Math.max(image.width, image.height));
  image
    .resize({
      width: Math.max(1, Math.round(image.width * scale)),
      height: Math.max(1, Math.round(image.height * scale)),
    })
    .blur(22);
  const previewBytes = await image.encodeJPEG({ quality: 58 });
  const { error: uploadError } = await service.storage
    .from(PREVIEW_BUCKET)
    .upload(previewPath, previewBytes, {
      contentType: "image/jpeg",
      upsert: true,
    });
  if (uploadError) throw uploadError;

  const { data: updated, error: updateError } = await service
    .from("gems")
    .update({ preview_photo_path: previewPath })
    .eq("id", gemId)
    .eq("author_id", userId)
    .eq("photo_path", gem.photo_path)
    .select("id")
    .maybeSingle();

  if (updateError || !updated) {
    const { error: cleanupError } = await service.storage
      .from(PREVIEW_BUCKET)
      .remove([previewPath]);
    if (updateError) throw updateError;
    if (cleanupError) {
      throw new Error(`The photo changed during preview generation, and cleanup failed: ${cleanupError.message}`);
    }
    throw new HttpError(409, "The gem photo changed while its preview was being generated. Try again.");
  }

  if (gem.preview_photo_path && gem.preview_photo_path !== previewPath) {
    const { error: cleanupError } = await service.storage
      .from(PREVIEW_BUCKET)
      .remove([gem.preview_photo_path]);
    if (cleanupError) {
      console.error("Could not remove the previous gem preview", cleanupError);
    }
  }

  return previewPath;
}

async function getVisiblePreviewUrls(
  service: ReturnType<typeof getServiceClient>,
  userClient: Awaited<ReturnType<typeof authenticate>>["userClient"],
  body: Record<string, unknown>
) {
  const gemIds = body.gemIds;
  const latitude = body.latitude;
  const longitude = body.longitude;
  if (!isUuidArray(gemIds)) {
    throw new HttpError(400, "Provide up to 100 valid gem IDs.");
  }
  if (
    !isNumberOrNull(latitude) ||
    !isNumberOrNull(longitude) ||
    (latitude === null) !== (longitude === null) ||
    (latitude !== null && (latitude < -90 || latitude > 90)) ||
    (longitude !== null && (longitude < -180 || longitude > 180))
  ) {
    throw new HttpError(400, "Provide valid latitude and longitude values.");
  }
  if (gemIds.length === 0) return {};

  const { data: visibleRows, error: visibilityError } = await userClient.rpc(
    "get_visible_gems",
    {
      p_latitude: latitude,
      p_longitude: longitude,
    }
  );
  if (visibilityError) throw visibilityError;

  const requestedIds = new Set(gemIds);
  const visibleIds = (visibleRows ?? [])
    .filter((row: { id: string }) => requestedIds.has(row.id))
    .map((row: { id: string }) => row.id);
  if (visibleIds.length === 0) return {};

  const { data: gems, error: gemError } = await service
    .from("gems")
    .select("id, preview_photo_path")
    .in("id", visibleIds);
  if (gemError) throw gemError;

  const withPreviews = (gems ?? []).flatMap(
    (gem: { id: string; preview_photo_path: unknown }) =>
      typeof gem.preview_photo_path === "string"
        ? [{ id: gem.id, previewPhotoPath: gem.preview_photo_path }]
        : []
  );
  if (withPreviews.length === 0) return {};

  const paths = withPreviews.map((gem) => gem.previewPhotoPath);
  const { data: signedRows, error: signingError } = await service.storage
    .from(PREVIEW_BUCKET)
    .createSignedUrls(paths, SIGNED_URL_SECONDS);
  if (signingError) throw signingError;

  const urlByPath = new Map<string, string>();
  for (const row of signedRows ?? []) {
    if (row.error) throw new Error(row.error);
    if (row.path && row.signedUrl) urlByPath.set(row.path, row.signedUrl);
  }

  return Object.fromEntries(
    withPreviews.flatMap((gem) => {
      const signedUrl = urlByPath.get(gem.previewPhotoPath);
      return signedUrl ? [[gem.id, signedUrl]] : [];
    })
  );
}

async function removePreview(
  service: ReturnType<typeof getServiceClient>,
  userId: string,
  body: Record<string, unknown>
) {
  const gemId = body.gemId;
  const previewPath = body.previewPhotoPath;
  if (!isUuid(gemId) || !isGemPhotoPath(previewPath, userId, gemId)) {
    throw new HttpError(400, "Provide a valid preview path for one of your gems.");
  }

  const { error } = await service.storage
    .from(PREVIEW_BUCKET)
    .remove([previewPath]);
  if (error) throw error;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return respond(405, { error: "Use POST for gem preview requests." });
  }

  try {
    const { user, userClient } = await authenticate(request);
    const service = getServiceClient();
    const body = await request.json() as unknown;
    if (!isRecord(body)) throw new HttpError(400, "Provide a valid request body.");

    switch (body.action) {
      case "generate": {
        if (!isUuid(body.gemId)) {
          throw new HttpError(400, "Provide a valid gem ID.");
        }
        const previewPhotoPath = await generatePreview(service, user.id, body.gemId);
        return respond(200, { previewPhotoPath });
      }
      case "signed-urls": {
        const previewUrls = await getVisiblePreviewUrls(service, userClient, body);
        return respond(200, { previewUrls });
      }
      case "remove": {
        await removePreview(service, user.id, body);
        return respond(200, { removed: true });
      }
      default:
        throw new HttpError(400, "Unknown gem preview action.");
    }
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    const message = error instanceof Error ? error.message : "The gem preview request failed.";
    if (status >= 500) console.error("Gem preview request failed", error);
    return respond(status, { error: message });
  }
});
