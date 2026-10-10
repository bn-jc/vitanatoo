/**
 * The share preview (og:image) of a real invitation: its cover photo cut to
 * 1200×630 at the couple's focus point, served by src/app/og/cover/[id].
 * Kept apart from the route so the maths is testable.
 */
import type { Invitation } from "@/lib/invitations";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/**
 * How to cut a `imgWidth`×`imgHeight` photo to `width`×`height`: scale it to
 * cover, then take the window that puts the focus point (percent) where CSS
 * `object-position: x% y%` would, so the preview matches the cover.
 */
export function shareCrop(
  imgWidth: number,
  imgHeight: number,
  focus: { x: number; y: number },
  { width, height } = SHARE_IMAGE_SIZE,
) {
  const scale = Math.max(width / imgWidth, height / imgHeight);
  const resizeWidth = Math.max(width, Math.round(imgWidth * scale));
  const resizeHeight = Math.max(height, Math.round(imgHeight * scale));
  return {
    resizeWidth,
    resizeHeight,
    left: Math.round(((resizeWidth - width) * focus.x) / 100),
    top: Math.round(((resizeHeight - height) * focus.y) / 100),
    width,
    height,
  };
}

/** A short code that changes whenever the cover photo or its focus point
 * does, so WhatsApp and others fetch the new preview instead of a cached one. */
function version(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}

/** The og:image path for an invitation with a cover photo. */
export function shareImagePath(inv: Pick<Invitation, "id" | "splashImage" | "splashFocus">): string {
  return `/og/cover/${inv.id}?v=${version(`${inv.splashImage}|${inv.splashFocus ?? ""}`)}`;
}
