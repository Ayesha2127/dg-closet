import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { dataPath } from "@/lib/server/store";

export const runtime = "nodejs";

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  mp4: "video/mp4",
  webm: "video/webm",
};

const SAFE_NAME = /^[a-z0-9-]+\.(jpg|jpeg|png|webp|mp4|webm)$/;

/** Public read of uploaded product media from ./data/media. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  if (!SAFE_NAME.test(file)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  try {
    const bytes = await fs.readFile(path.join(dataPath("media"), file));
    const ext = file.split(".").pop()!.toLowerCase();
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": MIME[ext] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
}
