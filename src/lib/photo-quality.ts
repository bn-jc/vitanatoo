/**
 * Photos saved before uploads kept their size (#200: story and gallery photos
 * at 1600px, the couple's at 1200px) can be as small as 600px, which looks
 * soft on a tablet or a sharp phone screen. Settings marks them so the couple
 * knows which to upload again.
 */
export const LOW_RES_LONG_SIDE = 1000;

/** Whether a photo of this size (its natural pixels) is too small to look
 * sharp in the invitation. False until it has loaded (0×0). */
export function isLowResPhoto(width: number, height: number): boolean {
  return width > 0 && height > 0 && Math.max(width, height) < LOW_RES_LONG_SIDE;
}
