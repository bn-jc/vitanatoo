/**
 * Shapes and maths of saved photos (photo-upload.ts) and of the crop window
 * the couple's square photos go through (Settings > ImageCropModal +
 * useImageUpload), which share these, so what the owner frames is what gets
 * saved.
 */

/** The preview box is at most this wide/tall, in CSS px. */
const PREVIEW_MAX_WIDTH = 320;
const PREVIEW_MAX_HEIGHT = 360;
/** Longest side of a saved cover, gallery or story photo. */
const COVER_LONG_SIDE = 1600;
/** Photos that keep their own shape: the cover, gallery photos (the
 * gallery's tiles crop them, but its masonry layout and full-screen viewer
 * show the whole photo) and the story photo (its box is square, taller or a
 * wide band depending on the screen; up to 720px wide on a tablet, so a small
 * square looked soft there); and an anniversary's photo of the two together. */
const OWN_SHAPE_FIELDS = new Set(["splashImage", "gallery", "storyImage", "closingImage", "heroImage"]);
/** Every other photo (the couple's) is saved as this square: shown up to
 * about 320px, so sharp on screens with up to 3× pixel density. */
const SQUARE_SIDE = 1200;

/** The preview box of a photo cut square, in CSS px. */
export const PORTRAIT_BOX = PREVIEW_MAX_WIDTH;

/** Whether this photo is saved whole; the others are cut square in the crop window. */
export const keepsOwnShape = (field: string) => OWN_SHAPE_FIELDS.has(field);

export interface CropFrame {
  /** Size of the saved image, in px. */
  outWidth: number;
  outHeight: number;
  /** Size of the preview box in the modal, in CSS px. */
  boxWidth: number;
  boxHeight: number;
}

/**
 * The cover photo fills the whole screen, which is tall on a phone and wide on
 * a computer, so no one fixed shape suits it: it keeps the photo's own shape
 * (the invite crops it to the screen). Gallery and story photos keep theirs
 * too; the couple's photos are square.
 * `imgWidth`/`imgHeight` may be 0 while the photo is still loading.
 */
export function cropFrame(field: string, imgWidth: number, imgHeight: number): CropFrame {
  if (!OWN_SHAPE_FIELDS.has(field)) {
    return { outWidth: SQUARE_SIDE, outHeight: SQUARE_SIDE, boxWidth: PREVIEW_MAX_WIDTH, boxHeight: PREVIEW_MAX_WIDTH };
  }
  const aspect = imgWidth > 0 && imgHeight > 0 ? imgWidth / imgHeight : 1;
  const outWidth = aspect >= 1 ? COVER_LONG_SIDE : Math.round(COVER_LONG_SIDE * aspect);
  const outHeight = aspect >= 1 ? Math.round(COVER_LONG_SIDE / aspect) : COVER_LONG_SIDE;
  const boxWidth = Math.min(PREVIEW_MAX_WIDTH, PREVIEW_MAX_HEIGHT * aspect);
  return { outWidth, outHeight, boxWidth, boxHeight: boxWidth / aspect };
}

/** How much to shrink the preview box (1 = full size) so it fits this much room. */
export function previewFit(frame: CropFrame, roomWidth: number, roomHeight: number): number {
  return Math.min(1, Math.max(0.1, Math.min(roomWidth / frame.boxWidth, roomHeight / frame.boxHeight)));
}

/**
 * Where the photo is drawn inside a `frameWidth`×`frameHeight` frame: scaled
 * to cover it, zoomed by `scale`, centred, then moved by `offset` (dragged in
 * the preview box, so in box px — `offsetScale` turns it into frame px).
 */
export function placeInFrame(
  imgWidth: number,
  imgHeight: number,
  frameWidth: number,
  frameHeight: number,
  scale: number,
  offset: { x: number; y: number },
  offsetScale = 1
) {
  const cover = Math.max(frameWidth / imgWidth, frameHeight / imgHeight) * scale;
  const width = imgWidth * cover;
  const height = imgHeight * cover;
  return {
    x: (frameWidth - width) / 2 + offset.x * offsetScale,
    y: (frameHeight - height) / 2 + offset.y * offsetScale,
    width,
    height,
  };
}
