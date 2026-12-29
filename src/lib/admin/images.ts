import { randomUUID } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type DetectedImage = { ext: "jpg" | "png" | "webp"; contentType: string };

/** Detects the real image type from file bytes (never trusts the filename or MIME header). */
export function detectImageType(bytes: Uint8Array): DetectedImage | null {
  if (bytes.length > 12) {
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return { ext: "jpg", contentType: "image/jpeg" };
    }
    if (
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
    ) {
      return { ext: "png", contentType: "image/png" };
    }
    const riff = String.fromCharCode(...bytes.slice(0, 4));
    const webp = String.fromCharCode(...bytes.slice(8, 12));
    if (riff === "RIFF" && webp === "WEBP") {
      return { ext: "webp", contentType: "image/webp" };
    }
  }
  return null;
}

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

/** Validates and uploads one image File to a public Supabase Storage bucket. */
export async function uploadImage(file: File, bucket: string, folder: string): Promise<UploadResult> {
  if (file.size === 0) return { ok: false, error: "Empty file." };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: "Each photo must be 5 MB or smaller." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return { ok: false, error: "Only JPG, PNG or WebP photos are allowed." };

  const path = `${folder}/${randomUUID()}.${type.ext}`;
  const db = createAdminClient();
  const { error } = await db.storage.from(bucket).upload(path, bytes, {
    contentType: type.contentType,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) return { ok: false, error: `Upload failed: ${error.message}` };

  const { data } = db.storage.from(bucket).getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}

/** Deletes an object given its public URL, only when it belongs to the given bucket. */
export async function removeImageByUrl(url: string, bucket: string): Promise<void> {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return;
  const path = decodeURIComponent(url.slice(idx + marker.length));
  await createAdminClient().storage.from(bucket).remove([path]);
}
