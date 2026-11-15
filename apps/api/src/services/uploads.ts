export const MAX_SLIP_BYTES = 5 * 1024 * 1024;

type SlipOk = { ok: true; mime: string; ext: string; bytes: ArrayBuffer };
type SlipErr = { ok: false; error: "too_large" | "empty" | "bad_type" };

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);

/** Detect type from the file signature — never trust the client MIME/extension. */
export function sniff(b: Uint8Array): { mime: string; ext: string } | null {
  if (startsWith(b, [0xff, 0xd8, 0xff])) return { mime: "image/jpeg", ext: "jpg" };
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", ext: "png" };
  if (startsWith(b, [0x52, 0x49, 0x46, 0x46]) && startsWith(b, [0x57, 0x45, 0x42, 0x50], 8)) return { mime: "image/webp", ext: "webp" };
  if (startsWith(b, [0x25, 0x50, 0x44, 0x46, 0x2d])) return { mime: "application/pdf", ext: "pdf" };
  return null;
}

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/** Public images: JPEG/PNG/WebP only (no PDF), max 2 MB, type from file signature. */
export async function validateImage(file: File): Promise<SlipOk | SlipErr> {
  if (file.size === 0) return { ok: false, error: "empty" };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "too_large" };
  const bytes = await file.arrayBuffer();
  const kind = sniff(new Uint8Array(bytes, 0, Math.min(16, bytes.byteLength)));
  if (!kind || kind.mime === "application/pdf") return { ok: false, error: "bad_type" };
  return { ok: true, ...kind, bytes };
}

export async function validateSlip(file: File): Promise<SlipOk | SlipErr> {
  if (file.size === 0) return { ok: false, error: "empty" };
  if (file.size > MAX_SLIP_BYTES) return { ok: false, error: "too_large" };
  const bytes = await file.arrayBuffer();
  const kind = sniff(new Uint8Array(bytes, 0, Math.min(16, bytes.byteLength)));
  if (!kind) return { ok: false, error: "bad_type" };
  return { ok: true, ...kind, bytes };
}
