import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { smallPhotoPath } from "@/lib/photo-variants";

/**
 * Media storage — any S3-compatible object storage works: Cloudflare R2,
 * MinIO, Backblaze B2, DigitalOcean Spaces, AWS S3 itself, etc. Point
 * S3_ENDPOINT at whichever provider the owner has an account with; nothing
 * here is Cloudflare-specific.
 */

const rawEndpoint = process.env.S3_ENDPOINT || "https://dummy.s3.endpoint.com";
const bucketName = process.env.S3_BUCKET_NAME || "dummy-bucket";

// Remove bucket name from endpoint if it was accidentally included
const endpoint = rawEndpoint.endsWith(bucketName)
  ? rawEndpoint.replace(new RegExp(`/${bucketName}$`), "")
  : rawEndpoint;

export const s3 = new S3Client({
  region: process.env.S3_REGION || "auto",
  endpoint: endpoint,
  // Path-style addressing (bucket in the URL path, not a subdomain) — needed
  // for MinIO and some other self-hosted providers that don't do per-bucket
  // virtual-host DNS. Off by default since R2/AWS S3 work with the SDK's
  // default virtual-hosted-style addressing.
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
  credentials: {
    accessKeyId: (process.env.S3_ACCESS_KEY_ID || "dummy-key") as string,
    secretAccessKey: (process.env.S3_SECRET_ACCESS_KEY || "dummy-secret") as string,
  },
});

export const STORAGE_BUCKET = bucketName;

export function getStoragePublicUrl(): string {
  const url = process.env.S3_PUBLIC_URL || "https://dummy-public.s3.endpoint.com";
  return url.endsWith("/") ? url.slice(0, -1) : url;
}

/**
 * Object key for a new upload: `[S3_KEY_PREFIX]users/{userId}/{id}.{ext}`.
 * `S3_KEY_PREFIX` (e.g. "ana-joao/") is optional and lets several couples'
 * instances share one bucket while keeping each couple's media under its own
 * folder — so offboarding a couple is "delete that prefix". A missing
 * trailing slash is added; leading slashes are stripped.
 */
export function buildUploadKey(userId: string, id: string, extension: string): string {
  return `${userFolder(userId)}${id}.${extension}`;
}

/** Where a user's uploads live: `[S3_KEY_PREFIX]users/{userId}/`. */
export function userFolder(userId: string): string {
  const rawPrefix = (process.env.S3_KEY_PREFIX || "").trim().replace(/^\/+/, "");
  const prefix = rawPrefix && !rawPrefix.endsWith("/") ? `${rawPrefix}/` : rawPrefix;
  return `${prefix}users/${userId}/`;
}

/**
 * Extracts the S3 object key from a public storage URL.
 */
export function getStorageKey(url: string | null | undefined): string | null {
  if (!url) return null;
  const publicUrl = getStoragePublicUrl();
  if (!url.startsWith(publicUrl)) return null;
  const parts = url.split(publicUrl + "/");
  if (parts.length > 1) {
    return parts[1];
  }
  return null;
}

/** The names of the files in `folder` that any of the record's fields link to (images, music, the gallery's JSON). */
export function filesIn(folder: string, record: object): string[] {
  const start = `${getStoragePublicUrl()}/${folder}`;
  const names = new Set<string>();
  for (const value of Object.values(record)) {
    if (typeof value !== "string") continue;
    for (const piece of value.split(start).slice(1)) {
      const name = piece.match(/^[\w.-]+/)?.[0];
      if (name) names.add(name);
    }
  }
  return [...names];
}

/**
 * Extracts the URL from a gallery image entry, which may be a legacy plain
 * URL string or a {url, caption} object.
 */
export function getGalleryImageUrl(img: unknown): string | null {
  if (typeof img === "string") return img;
  if (img && typeof img === "object" && typeof (img as { url?: unknown }).url === "string") {
    return (img as { url: string }).url;
  }
  return null;
}

/**
 * Safely deletes a file from the storage bucket.
 */
export async function deleteStorageAsset(url: string | null | undefined): Promise<void> {
  const key = getStorageKey(url);
  if (!key) return;
  // A photo's small copy (src/lib/photo-variants.ts) goes with it.
  for (const k of [key, smallPhotoPath(key)]) {
    if (!k) continue;
    try {
      await s3.send(new DeleteObjectCommand({ Bucket: STORAGE_BUCKET, Key: k }));
    } catch (error) {
      console.error(`Failed to delete asset ${k} from storage:`, error);
    }
  }
}

/**
 * Deletes all uploaded assets associated with an invitation: only files in
 * its owner's own folder (userFolder()). Its image fields are links the
 * owner can set to anything, so on the shared app one customer could
 * otherwise point theirs at another's photo and delete it with the invitation.
 * `stillUsed` are the names of files their other invitations show too (a copy
 * shares its original's), which stay.
 */
export async function deleteInvitationAssets(invitation: {
  /** The invitation's owner: only their files are deleted. */
  userId: string;
  brideImage?: string | null;
  groomImage?: string | null;
  heroImage?: string | null;
  splashImage?: string | null;
  videoUrl?: string | null;
  storyImage?: string | null;
  closingImage?: string | null;
  musicUrl?: string | null;
  galleryImages?: string | unknown[] | null;
}, stillUsed: ReadonlySet<string> = new Set()): Promise<void> {
  const fields = [
    invitation.brideImage,
    invitation.groomImage,
    invitation.heroImage,
    invitation.splashImage,
    invitation.videoUrl,
    invitation.storyImage,
    invitation.closingImage,
    invitation.musicUrl
  ];

  const keysToDelete = new Set<string>();
  for (const url of fields) {
    const key = getStorageKey(url);
    if (key) keysToDelete.add(key);
  }

  if (invitation.galleryImages) {
    try {
      const images = typeof invitation.galleryImages === "string"
        ? JSON.parse(invitation.galleryImages)
        : invitation.galleryImages;
      if (Array.isArray(images)) {
        for (const img of images) {
          const key = getStorageKey(getGalleryImageUrl(img));
          if (key) keysToDelete.add(key);
        }
      }
    } catch (e) {
      console.error("Failed to parse galleryImages for deletion:", e);
    }
  }

  const ownFolder = userFolder(invitation.userId);
  for (const key of [...keysToDelete]) {
    if (!key.startsWith(ownFolder) || stillUsed.has(key.slice(ownFolder.length))) keysToDelete.delete(key);
  }

  // Photos' small copies (src/lib/photo-variants.ts) go with them.
  for (const key of [...keysToDelete]) {
    const small = smallPhotoPath(key);
    if (small) keysToDelete.add(small);
  }

  // Delete all keys in parallel to optimize execution time
  await Promise.all(
    Array.from(keysToDelete).map(async (key) => {
      try {
        const command = new DeleteObjectCommand({
          Bucket: STORAGE_BUCKET,
          Key: key,
        });
        await s3.send(command);
      } catch (error) {
        console.error(`Failed to delete asset ${key} from storage:`, error);
      }
    })
  );
}
