/**
 * Where to put a photo so the people in it stay in view: maths only, given the
 * faces found in it (face-detect.ts). Positions are fractions of the photo, 0 to 1.
 */
import { toCoverFocus } from "@/lib/cover-focus";

export interface FaceBox { x: number; y: number; width: number; height: number }

const area = (f: FaceBox) => f.width * f.height;

/** The people the photo is of, biggest first: without the small faces behind them, nor the same face found twice. */
export function mainFaces(faces: FaceBox[]): FaceBox[] {
  const kept: FaceBox[] = [];
  for (const f of [...faces].sort((a, b) => area(b) - area(a))) {
    const cx = f.x + f.width / 2, cy = f.y + f.height / 2;
    const same = kept.some((k) => cx > k.x && cx < k.x + k.width && cy > k.y && cy < k.y + k.height);
    if (!same && (kept.length === 0 || f.height >= kept[0].height * 0.4)) kept.push(f);
  }
  return kept;
}

/** The whole head around a face: hair or a crown above it, the chin below. */
function head(f: FaceBox) {
  return {
    left: Math.max(0, f.x - f.width * 0.25), right: Math.min(1, f.x + f.width * 1.25),
    top: Math.max(0, f.y - f.height * 0.6), bottom: Math.min(1, f.y + f.height * 1.25),
  };
}

/**
 * The focus point ("x% y%") that keeps every main face in view, or null with
 * none found. A CSS position p shows the part of the photo from p(1-f) to
 * p(1-f)+f, f being how much of it fits: start/(1-size) keeps the whole group
 * in for any f that has room for it.
 */
export function focusOnFaces(faces: FaceBox[]): string | null {
  const heads = mainFaces(faces).map(head);
  if (!heads.length) return null;
  const position = (from: number, to: number) => (to - from >= 1 ? 50 : (from / (1 - (to - from))) * 100);
  return toCoverFocus(
    position(Math.min(...heads.map((h) => h.left)), Math.max(...heads.map((h) => h.right))),
    position(Math.min(...heads.map((h) => h.top)), Math.max(...heads.map((h) => h.bottom))),
  );
}

export const MAX_ZOOM = 3;

/** The offset kept so the photo always fills the square box, at this zoom (see placeInFrame). */
export function clampOffset(img: { width: number; height: number }, box: number, scale: number, offset: { x: number; y: number }) {
  const cover = (box / Math.min(img.width, img.height)) * scale;
  const clamp = (value: number, size: number) => {
    const room = Math.max(0, (size * cover - box) / 2);
    return Math.min(room, Math.max(-room, value)) || 0;
  };
  return { x: clamp(offset.x, img.width), y: clamp(offset.y, img.height) };
}

/** How a square portrait starts out: the main face a little above the middle, zoomed in when it's far away. */
export function framePortrait(img: { width: number; height: number }, box: number, faces: FaceBox[]) {
  const [face] = mainFaces(faces);
  if (!face) return { scale: 1, offset: { x: 0, y: 0 } };
  const cover = box / Math.min(img.width, img.height);
  // The face about a quarter of the box: head and shoulders.
  const scale = Math.min(MAX_ZOOM, Math.max(1, (box * 0.27) / (face.height * img.height * cover)));
  const zoomed = cover * scale;
  return {
    scale,
    offset: clampOffset(img, box, scale, {
      x: (0.5 - (face.x + face.width / 2)) * img.width * zoomed,
      y: (0.5 - (face.y + face.height / 2)) * img.height * zoomed - box * 0.08,
    }),
  };
}
