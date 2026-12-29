/** Whether a bride's or groom's photo is missing or still one the system put
 * there: tells who only kept the default names from who has no photos yet. */
export function isPlaceholderImage(url?: string | null): boolean {
  if (!url) return true;
  return [
    "wXyVYouDE_KN_V_OCE3cW", "Gs-_ljlz6uhIdGjf2pPeB", "demo-bride", "demo-groom",
    "photo-1549417229-aa67d3263c09", "photo-1550005814-239401968846",
  ].some((id) => url.includes(id));
}
