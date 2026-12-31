/**
 * Server-side file-signature (magic-byte) sniffing.
 *
 * Client-declared MIME types and filename extensions are attacker-controlled
 * and must never be trusted alone. Every upload is checked against the real
 * byte signature of its content before it is accepted or stored.
 */

export type ImageType = "image/jpeg" | "image/png" | "image/webp";
export type VideoType = "video/mp4" | "video/webm";

function startsWith(bytes: Buffer, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((b, i) => bytes[offset + i] === b);
}

export function sniffImageType(bytes: Buffer): ImageType | null {
  // JPEG: FF D8 FF
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return "image/png";
  // WEBP: "RIFF" .... "WEBP"
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  )
    return "image/webp";
  return null;
}

export function sniffVideoType(bytes: Buffer): VideoType | null {
  // MP4 / ISO BMFF: .... "ftyp"
  if (startsWith(bytes, [0x66, 0x74, 0x79, 0x70], 4)) return "video/mp4";
  // WebM / Matroska: 1A 45 DF A3
  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) return "video/webm";
  return null;
}

/** Reads only the first bytes of the upload — never the whole file. */
export async function sniffImageUpload(
  file: File,
): Promise<ImageType | null> {
  const head = Buffer.from(await file.slice(0, 16).arrayBuffer());
  return sniffImageType(head);
}

export async function sniffVideoUpload(
  file: File,
): Promise<VideoType | null> {
  const head = Buffer.from(await file.slice(0, 16).arrayBuffer());
  return sniffVideoType(head);
}
