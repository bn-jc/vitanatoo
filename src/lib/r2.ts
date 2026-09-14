import { S3Client, DeleteObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { prisma } from "@/lib/db";

const rawEndpoint = process.env.R2_ENDPOINT || "https://dummy.r2.endpoint.com";
const bucketName = process.env.R2_BUCKET_NAME || "dummy-bucket";

// Remove bucket name from endpoint if it was accidentally included
const endpoint = rawEndpoint.endsWith(bucketName)
  ? rawEndpoint.replace(new RegExp(`/${bucketName}$`), "")
  : rawEndpoint;

export const r2 = new S3Client({
  region: "auto",
  endpoint: endpoint,
  credentials: {
    accessKeyId: (process.env.R2_ACCESS_KEY_ID || "dummy-key") as string,
    secretAccessKey: (process.env.R2_SECRET_ACCESS_KEY || "dummy-secret") as string,
  },
});

export const R2_BUCKET = bucketName;

export function getR2PublicUrl(): string {
  const url = process.env.R2_PUBLIC_URL || "https://dummy-public.r2.endpoint.com";
  return url.endsWith("/") ? url.slice(0, -1) : url;
}

/**
 * Extracts the S3 Key from a public R2 URL.
 */
export function getR2Key(url: string | null | undefined): string | null {
  if (!url) return null;
  const publicUrl = getR2PublicUrl();
  if (!url.startsWith(publicUrl)) return null;
  const parts = url.split(publicUrl + "/");
  if (parts.length > 1) {
    return parts[1];
  }
  return null;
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
 * Safely deletes a file from the R2 bucket.
 */
export async function deleteR2Asset(url: string | null | undefined): Promise<void> {
  const key = getR2Key(url);
  if (!key) return;
  try {
    const command = new DeleteObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
    });
    await r2.send(command);
  } catch (error) {
    console.error(`Failed to delete asset ${key} from R2:`, error);
  }
}

/**
 * Deletes all R2 uploaded assets associated with an invitation.
 */
export async function deleteInvitationAssets(invitation: {
  brideImage?: string | null;
  groomImage?: string | null;
  heroImage?: string | null;
  splashImage?: string | null;
  videoUrl?: string | null;
  storyImage?: string | null;
  musicUrl?: string | null;
  galleryImages?: string | unknown[] | null;
}): Promise<void> {
  const fields = [
    invitation.brideImage,
    invitation.groomImage,
    invitation.heroImage,
    invitation.splashImage,
    invitation.videoUrl,
    invitation.storyImage,
    invitation.musicUrl
  ];

  const keysToDelete = new Set<string>();
  for (const url of fields) {
    const key = getR2Key(url);
    if (key) keysToDelete.add(key);
  }

  if (invitation.galleryImages) {
    try {
      const images = typeof invitation.galleryImages === "string"
        ? JSON.parse(invitation.galleryImages)
        : invitation.galleryImages;
      if (Array.isArray(images)) {
        for (const img of images) {
          const key = getR2Key(getGalleryImageUrl(img));
          if (key) keysToDelete.add(key);
        }
      }
    } catch (e) {
      console.error("Failed to parse galleryImages for deletion:", e);
    }
  }

  // Delete all keys in parallel to optimize execution time
  await Promise.all(
    Array.from(keysToDelete).map(async (key) => {
      try {
        const command = new DeleteObjectCommand({
          Bucket: R2_BUCKET,
          Key: key,
        });
        await r2.send(command);
      } catch (error) {
        console.error(`Failed to delete asset ${key} from R2:`, error);
      }
    })
  );
}

/**
 * Dynamically computes total active R2 space used by a user's invitations.
 * Optimized to fetch only objects prefixed with the user's ID rather than the entire bucket.
 */
export async function getUserStorageUsage(userId: string): Promise<number> {
  let totalSize = 0;
  let isTruncated = true;
  let continuationToken: string | undefined = undefined;

  try {
    while (isTruncated) {
      const listCommand: ListObjectsV2Command = new ListObjectsV2Command({
        Bucket: R2_BUCKET,
        Prefix: `users/${userId}/`,
        ContinuationToken: continuationToken,
      });
      const listRes = await r2.send(listCommand);
      if (listRes.Contents) {
        for (const item of listRes.Contents) {
          if (item.Size !== undefined) {
            totalSize += item.Size;
          }
        }
      }
      isTruncated = listRes.IsTruncated ?? false;
      continuationToken = listRes.NextContinuationToken;
    }
  } catch (e) {
    console.error("Failed to list R2 files for storage quota check:", e);
  }

  return totalSize;
}


