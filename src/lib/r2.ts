import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";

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
export async function deleteInvitationAssets(invitation: any): Promise<void> {
  const fields = [
    invitation.brideImage,
    invitation.groomImage,
    invitation.heroImage,
    invitation.splashImage,
    invitation.coupleVideoUrl,
    invitation.storyImage,
    invitation.musicUrl
  ];

  for (const url of fields) {
    if (url) await deleteR2Asset(url);
  }

  if (invitation.galleryImages) {
    try {
      const images = typeof invitation.galleryImages === "string"
        ? JSON.parse(invitation.galleryImages)
        : invitation.galleryImages;
      if (Array.isArray(images)) {
        for (const img of images) {
          if (img) await deleteR2Asset(img);
        }
      }
    } catch (e) {
      console.error("Failed to parse galleryImages for deletion:", e);
    }
  }
}
