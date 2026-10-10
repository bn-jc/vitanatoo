import sharp from "sharp";
import { prisma } from "@/lib/db";
import { coverFocusPoint } from "@/lib/cover-focus";
import { loadCardPhoto } from "@/lib/rsvp-card-render";
import { shareCrop } from "@/lib/share-image";
import { getSiteUrl } from "@/lib/site-url";
import { logError } from "@/lib/logger";

/**
 * GET /og/cover/{invitationId} — the share preview of a real invitation (its
 * og:image, see src/app/[eventSlug]/[guestSlug]/page.tsx): the cover photo
 * cut to 1200×630 at the couple's focus point, as a JPEG small enough for
 * WhatsApp's link previews. Anyone with a guest or preview link sees the cover
 * anyway; the invitation id isn't guessable. If the photo can't be cut, this
 * redirects to the photo itself, so the preview still shows something.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inv = await prisma.invitation.findUnique({ where: { id }, select: { splashImage: true, splashFocus: true } });
  if (!inv?.splashImage) return new Response("Not found", { status: 404 });

  try {
    const dataUri = await loadCardPhoto(inv.splashImage);
    if (!dataUri) throw new Error("couldn't load the cover photo");
    const photo = Buffer.from(dataUri.slice(dataUri.indexOf(",") + 1), "base64");
    // .rotate() applies the EXIF orientation, as a browser shows the photo.
    const meta = await sharp(photo).rotate().toBuffer({ resolveWithObject: true });
    const crop = shareCrop(meta.info.width, meta.info.height, coverFocusPoint(inv));
    const jpeg = await sharp(meta.data)
      .resize(crop.resizeWidth, crop.resizeHeight)
      .extract({ left: crop.left, top: crop.top, width: crop.width, height: crop.height })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();
    return new Response(new Uint8Array(jpeg), {
      headers: {
        "Content-Type": "image/jpeg",
        // The page's link carries a version that changes with the photo or
        // its focus point, so a day's caching never shows a stale preview.
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (error) {
    logError("Share image", error);
    const url = inv.splashImage.startsWith("/") ? `${getSiteUrl()}${inv.splashImage}` : inv.splashImage;
    return Response.redirect(url, 302);
  }
}
