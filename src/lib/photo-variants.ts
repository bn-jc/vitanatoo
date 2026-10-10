/**
 * Small copies of uploaded photos, for guests on phones. Every photo uploaded
 * to this instance's storage also gets an 800px-wide WebP next to it
 * (`…/abc.jpg` → `…/abc.w800.webp`), made at upload (src/app/api/upload) or,
 * for photos from before, once at boot (photo-variants-server.ts). The
 * invitation shows it where the photo is drawn small (gallery tiles, the
 * couple's photos, the story photo on a phone), and the original elsewhere.
 * No database field: the name says where it is. Client-safe (no SDK).
 */

export const SMALL_PHOTO_WIDTH = 800;

/** This instance's storage address (S3_PUBLIC_URL, no trailing slash), read
 * at runtime on the server; null without one. Passed to the browser by the
 * root layout (useInstance().photoBase). */
export function storageBaseFromEnv(): string | null {
  const url = process.env.S3_PUBLIC_URL?.trim();
  return url ? url.replace(/\/+$/, "") : null;
}

const PHOTO_EXTENSION = /\.(jpe?g|png|webp)$/i;
const SMALL_SUFFIX = `.w${SMALL_PHOTO_WIDTH}.webp`;

/** Where a photo's small copy lives, as a storage key or URL like the one
 * given; null for files that don't get one (GIFs, audio, a small copy). */
export function smallPhotoPath(keyOrUrl: string): string | null {
  if (keyOrUrl.endsWith(SMALL_SUFFIX) || !PHOTO_EXTENSION.test(keyOrUrl)) return null;
  return keyOrUrl.replace(PHOTO_EXTENSION, SMALL_SUFFIX);
}

/** The small copy's URL, for photos in this instance's own storage
 * (`storageBase`, its S3_PUBLIC_URL); null for any other photo (demo and
 * template photos, or no storage configured). */
export function smallPhotoUrl(url: string | null | undefined, storageBase: string | null | undefined): string | null {
  if (!url || !storageBase || !url.startsWith(`${storageBase}/`)) return null;
  return smallPhotoPath(url);
}
