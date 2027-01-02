/**
 * The cover photo's focus point: the part of the photo the couple wants kept
 * in view when a screen crops it (tall on a phone, wide on a computer). Stored
 * on `Invitation.splashFocus` as a CSS position, "x% y%" in whole percent,
 * chosen in Settings > Capa; null follows the default.
 */
import type { Invitation } from "@/lib/invitations";

/**
 * Where the cover sits without a focus point. A tall photo on a wide screen
 * loses its top and bottom, and faces are usually in the upper part, so keep
 * more of the top. Covers saved as wide strips (before photos kept their own
 * shape) are never trimmed top/bottom, so they look the same.
 */
export const COVER_PHOTO_POSITION = "center 25%";
/** The same default as a point, for code that crops the photo itself. */
export const DEFAULT_COVER_FOCUS = { x: 50, y: 25 };

const FOCUS_PATTERN = /^(\d{1,3})% (\d{1,3})%$/;

/** null, or "x% y%" with whole x and y from 0 to 100. */
export function isCoverFocus(value: unknown): value is string | null {
  if (value === null) return true;
  if (typeof value !== "string") return false;
  const m = FOCUS_PATTERN.exec(value);
  return !!m && Number(m[1]) <= 100 && Number(m[2]) <= 100;
}

/** "x% y%" for a point given in percent (rounded, kept within 0–100). */
export function toCoverFocus(x: number, y: number): string {
  const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
  return `${clamp(x)}% ${clamp(y)}%`;
}

/** The point back as numbers, or null for the default. */
export function parseCoverFocus(focus: string | null | undefined): { x: number; y: number } | null {
  if (!focus || !isCoverFocus(focus)) return null;
  const [x, y] = focus.split(" ").map((p) => Number(p.slice(0, -1)));
  return { x, y };
}

/** The CSS position for this invitation's cover photo. */
export function coverPhotoPosition(inv: Pick<Invitation, "splashFocus">): string {
  return inv.splashFocus && isCoverFocus(inv.splashFocus) ? inv.splashFocus : COVER_PHOTO_POSITION;
}

/** This invitation's focus point as numbers (the default without one). */
export function coverFocusPoint(inv: Pick<Invitation, "splashFocus">): { x: number; y: number } {
  return parseCoverFocus(inv.splashFocus) ?? DEFAULT_COVER_FOCUS;
}

/** Cover styles that show the photo only blurred behind them, so the photo
 * moment after opening (Invitation.splashReveal) is offered for them only:
 * the hero cover shows the photo sharp already, and the sliding doors open
 * straight onto the invitation. */
export const REVEAL_COVER_STYLES = ["envelope", "clean", "seal"] as const;

/** Whether opening this invitation's cover shows the photo moment. */
export function revealsCoverPhoto(inv: Pick<Invitation, "splashReveal" | "splashImage" | "splashStyle" | "showSplash">): boolean {
  return !!inv.splashReveal
    && !!inv.splashImage
    && inv.showSplash !== false
    && (REVEAL_COVER_STYLES as readonly string[]).includes(inv.splashStyle || "envelope");
}

/** A gallery photo's own focus point, or null when it has none. */
export function galleryPhotoFocus(img: { focus?: string } | undefined): string | null {
  return img?.focus && isCoverFocus(img.focus) ? img.focus : null;
}

/** The story photo's own focus point, or null when it has none. */
export function storyPhotoFocus(inv: Pick<Invitation, "storyFocus">): string | null {
  return inv.storyFocus && isCoverFocus(inv.storyFocus) ? inv.storyFocus : null;
}

/** Where a cropped photo sits: its own focus point, else the cover's default
 * (centre 25%). Every photo box crops some photo top and bottom (a wide band
 * on a phone, a square for a tall photo), and centring cut off heads. */
export function photoPosition(focus: string | null | undefined): string {
  return validFocus(focus) ?? COVER_PHOTO_POSITION;
}

/** Where "Nossa História" shows its photo (see photoPosition). */
export function storyPhotoPosition(inv: Pick<Invitation, "storyFocus">): string {
  return photoPosition(inv.storyFocus);
}

/** A stored focus point if it's valid, else null (the photo's default). */
export function validFocus(value: string | null | undefined): string | null {
  return value && isCoverFocus(value) ? value : null;
}

/** Which focus point goes with each single-photo field, so a new upload of
 * that photo can clear the point chosen for the old one. */
export const PHOTO_FOCUS_FIELDS = {
  splashImage: "splashFocus",
  storyImage: "storyFocus",
  closingImage: "closingFocus",
  brideImage: "brideFocus",
  groomImage: "groomFocus",
} as const;

/** With a cover photo just added: shown sharp when they open a cover that otherwise only shows it blurred. */
export function coverReveal(inv: Pick<Invitation, "splashReveal" | "splashStyle">): { splashReveal: boolean } {
  return { splashReveal: inv.splashReveal || (REVEAL_COVER_STYLES as readonly string[]).includes(inv.splashStyle || "envelope") };
}

/** The cover photo again, closer, where the cover has just shown it whole. Only
 * when we know where the face is: without a focus point it would cut it off. */
export function closeUp(inv: Pick<Invitation, "splashFocus">): { transform: string; transformOrigin: string } | undefined {
  return inv.splashFocus ? { transform: "scale(1.5)", transformOrigin: coverPhotoPosition(inv) } : undefined;
}
