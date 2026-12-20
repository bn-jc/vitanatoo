import sharp from "sharp";
import { PutObjectCommand, GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { s3, STORAGE_BUCKET, getStorageKey, getGalleryImageUrl } from "@/lib/storage";
import { SMALL_PHOTO_WIDTH, smallPhotoPath } from "@/lib/photo-variants";

/** The small copy of a photo: 800px wide (never enlarged), upright (EXIF
 * rotation applied), as WebP. See src/lib/photo-variants.ts. */
export function makeSmallPhoto(photo: Buffer): Promise<Buffer> {
  return sharp(photo)
    .rotate()
    .resize({ width: SMALL_PHOTO_WIDTH, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
}

/** Makes and stores the small copy of the photo just stored at `key`. False
 * when this file doesn't get one (a GIF, audio). */
export async function storeSmallPhoto(key: string, photo: Buffer): Promise<boolean> {
  const smallKey = smallPhotoPath(key);
  if (!smallKey) return false;
  await s3.send(new PutObjectCommand({
    Bucket: STORAGE_BUCKET,
    Key: smallKey,
    Body: await makeSmallPhoto(photo),
    ContentType: "image/webp",
    CacheControl: "public, max-age=31536000, immutable",
  }));
  return true;
}

/** Every uploaded photo an invitation shows. */
export function invitationPhotoUrls(inv: {
  splashImage?: string | null;
  storyImage?: string | null;
  closingImage?: string | null;
  brideImage?: string | null;
  groomImage?: string | null;
  heroImage?: string | null;
  galleryImages?: string | null;
}): string[] {
  const urls = [inv.splashImage, inv.storyImage, inv.closingImage, inv.brideImage, inv.groomImage, inv.heroImage];
  try {
    const gallery = inv.galleryImages ? JSON.parse(inv.galleryImages) : [];
    if (Array.isArray(gallery)) urls.push(...gallery.map(getGalleryImageUrl));
  } catch {
    // Unreadable gallery: its photos just don't get a small copy.
  }
  return urls.filter((u): u is string => !!u);
}

/**
 * Gives every photo in storage without a small copy one: photos uploaded
 * before small copies existed. Skips any that already have one, so it's safe
 * to run again; the caller records when it's done.
 * @returns how many photos failed (left without a small copy).
 */
export async function backfillSmallPhotos(urls: string[]): Promise<{ made: number; failed: number }> {
  let made = 0;
  let failed = 0;
  for (const url of new Set(urls)) {
    const key = getStorageKey(url);
    const smallKey = key && smallPhotoPath(key);
    if (!key || !smallKey) continue;
    try {
      const exists = await s3.send(new HeadObjectCommand({ Bucket: STORAGE_BUCKET, Key: smallKey })).then(() => true, () => false);
      if (exists) continue;
      const original = await s3.send(new GetObjectCommand({ Bucket: STORAGE_BUCKET, Key: key }));
      const bytes = await original.Body?.transformToByteArray();
      if (!bytes) throw new Error("empty object");
      await storeSmallPhoto(key, Buffer.from(bytes));
      made++;
    } catch (error) {
      failed++;
      console.error(`Failed to make the small copy of ${key}:`, error);
    }
  }
  return { made, failed };
}
