import fs from "fs/promises";
import path from "path";

type PrivateStorageConfig = {
  baseUrl: string;
  bucket: string;
  serviceKey: string;
};

const PROOFS_DIR = path.join(process.cwd(), "data", "payment-proofs");

function config(): PrivateStorageConfig | null {
  const baseUrl = process.env.SUPABASE_STORAGE_URL?.trim().replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = process.env.PAYMENT_PROOF_STORAGE_BUCKET?.trim() || "dg-payment-proofs";
  if (!baseUrl || !serviceKey) return null;
  return { baseUrl, bucket, serviceKey };
}

export function privateProofStorageConfigured(): boolean {
  return Boolean(config());
}

function safeName(fileName: string): string | null {
  if (!/^[A-Za-z0-9._-]{1,120}$/.test(fileName)) return null;
  return fileName;
}

export async function savePrivatePaymentProof(
  fileName: string,
  bytes: Buffer,
  contentType: string,
): Promise<"supabase" | "local"> {
  const name = safeName(fileName);
  if (!name) throw new Error("Unsafe payment-proof filename.");

  const cfg = config();
  if (cfg) {
    const res = await fetch(
      `${cfg.baseUrl}/storage/v1/object/${cfg.bucket}/${name}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.serviceKey}`,
          apikey: cfg.serviceKey,
          "Content-Type": contentType,
          "x-upsert": "true",
        },
        body: new Uint8Array(bytes),
      },
    );
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(
        `[proof-storage] upload failed (${res.status}): ${detail.slice(0, 300)}`,
      );
      throw new Error("Could not securely store the payment proof.");
    }
    return "supabase";
  }

  await fs.mkdir(PROOFS_DIR, { recursive: true });
  await fs.writeFile(path.join(PROOFS_DIR, name), bytes);
  return "local";
}

export async function readPrivatePaymentProof(fileName: string): Promise<Buffer | null> {
  const name = safeName(fileName);
  if (!name) return null;

  const cfg = config();
  if (cfg) {
    try {
      const res = await fetch(
        `${cfg.baseUrl}/storage/v1/object/authenticated/${cfg.bucket}/${name}`,
        {
          headers: {
            Authorization: `Bearer ${cfg.serviceKey}`,
            apikey: cfg.serviceKey,
          },
        },
      );
      if (res.ok) return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      console.error(
        "[proof-storage] read error:",
        err instanceof Error ? err.message : err,
      );
    }
  }

  try {
    return await fs.readFile(path.join(PROOFS_DIR, name));
  } catch {
    return null;
  }
}
