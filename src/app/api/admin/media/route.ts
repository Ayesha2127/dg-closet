import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/server/session";
import { dataPath } from "@/lib/server/store";
import { storageConfigured, uploadToStorage } from "@/lib/server/storage";
import { rateLimit } from "@/lib/server/rate-limit";
import { sniffImageType, sniffVideoType } from "@/lib/server/file-signature";
import { exceedsContentLength } from "@/lib/server/request-limits";

export const runtime = "nodejs";

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

/**
 * Product media upload. Images: JPG/PNG/WEBP ≤6 MB, videos: MP4/WEBM ≤50 MB.
 * Destination, in order:
 *   1. Sanity asset CDN (only when SANITY is configured — currently dormant)
 *   2. Supabase Storage (when SUPABASE_STORAGE_* is configured) → permanent
 *      public URL, survives production deploys
 *   3. Local ./data/media (fallback) served via /api/media/… — always kept
 *      as a safety net so an upload is never lost
 * Never writes into ./public.
 */
export async function POST(request: Request) {
  const auth = await requirePermission("products.manage");
  if (auth instanceof NextResponse) return auth;

  if (await rateLimit(`admin-media:${auth.user.id}`, 15, 60_000)) {
    return NextResponse.json(
      { error: "Too many uploads. Please wait a minute and try again." },
      { status: 429 },
    );
  }

  if (exceedsContentLength(request, MAX_VIDEO_BYTES + 1024 * 1024)) {
    return NextResponse.json({ error: "The uploaded request is too large." }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const file = form.get("file");
  const kind = String(form.get("kind") ?? "image");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }

  const types = kind === "video" ? VIDEO_TYPES : IMAGE_TYPES;
  const ext = types[file.type];
  if (!ext) {
    return NextResponse.json(
      {
        error:
          kind === "video"
            ? "Video must be MP4 or WEBM."
            : "Image must be JPG, PNG, or WEBP.",
      },
      { status: 400 },
    );
  }

  const max = kind === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > max) {
    return NextResponse.json(
      {
        error: `${kind === "video" ? "Video" : "Image"} must be ${
          max / (1024 * 1024)
        } MB or smaller.`,
      },
      { status: 400 },
    );
  }

  const bytes = Buffer.from(await file.arrayBuffer());

  // Never trust the client-declared type or filename: verify the real
  // file signature. The declared type must match the actual content.
  const sniffed =
    kind === "video" ? sniffVideoType(bytes) : sniffImageType(bytes);
  if (!sniffed || sniffed !== file.type) {
    return NextResponse.json(
      {
        error:
          kind === "video"
            ? "Video must be MP4 or WEBM."
            : "Image must be JPG, PNG, or WEBP.",
      },
      { status: 400 },
    );
  }

  // 1. Supabase Storage — durable public URL (survives redeploys).
  if (storageConfigured()) {
    const url = await uploadToStorage(bytes, {
      folder: kind === "video" ? "videos" : "images",
      contentType: sniffed,
      extension: ext,
    });
    if (url) return NextResponse.json({ url });
    // Storage unreachable → fall through to local disk (never lose the file).
  }

  // 2. Local ./data/media fallback — existing behaviour, kept as a safety net.
  const name = `${crypto.randomUUID()}${ext}`;
  const dir = dataPath("media");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), bytes);

  return NextResponse.json({ url: `/api/media/${name}` });
}
