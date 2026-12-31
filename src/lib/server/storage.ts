import crypto from "crypto";

/**
 * Supabase Storage — durable home for admin-uploaded product media.
 *
 * Used only when SUPABASE_STORAGE_URL + SUPABASE_SERVICE_ROLE_KEY are set
 * (see .env.example §6). The service-role key lives exclusively on the
 * server and is never exposed to the browser or logged.
 *
 * When storage is not configured the caller keeps its existing local
 * ./data/media behaviour — nothing breaks, no migration required.
 */

type StorageConfig = {
  baseUrl: string;
  bucket: string;
  serviceKey: string;
};

export function storageConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_STORAGE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

function config(): StorageConfig | null {
  const baseUrl = process.env.SUPABASE_STORAGE_URL?.trim().replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "dg-media";
  if (!baseUrl || !serviceKey) return null;
  return { baseUrl, bucket, serviceKey };
}

/** Public, permanent URL for an object stored in the bucket. */
export function publicUrlFor(path: string): string | null {
  const cfg = config();
  if (!cfg) return null;
  return `${cfg.baseUrl}/storage/v1/object/public/${cfg.bucket}/${path}`;
}

/**
 * Upload one file to Supabase Storage.
 * Returns the public URL, or null when storage is unconfigured/unreachable —
 * the caller then falls back to local disk so an upload is never lost.
 */
export async function uploadToStorage(
  bytes: Buffer,
  options: { folder: string; contentType: string; extension: string },
): Promise<string | null> {
  const cfg = config();
  if (!cfg) return null;

  const objectPath = `${options.folder}/${crypto.randomUUID()}${options.extension}`;

  try {
    const res = await fetch(
      `${cfg.baseUrl}/storage/v1/object/${cfg.bucket}/${objectPath}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.serviceKey}`,
          "Content-Type": options.contentType,
          "x-upsert": "false",
        },
        body: new Uint8Array(bytes),
      },
    );

    if (!res.ok) {
      // Never log the key — only the status/body of the Storage response.
      const detail = await res.text().catch(() => "");
      console.error(
        `[storage] upload failed (${res.status}): ${detail.slice(0, 300)}`,
      );
      return null;
    }

    return publicUrlFor(objectPath);
  } catch (err) {
    console.error(
      "[storage] upload error:",
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}
