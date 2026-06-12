export function slugify(text: string): string {
  return text
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")           // replace spaces with -
    .replace(/[^\w\-]+/g, "")       // remove all non-word chars except hyphens
    .replace(/\-\-+/g, "-");        // replace multiple - with single -
}

export function getFirstWord(name: string): string {
  return name.trim().split(/\s+/)[0] || "";
}

export function generateGuestInviteSlug(brideName: string, groomName: string, guestName: string, guestId: string): string {
  const bride = slugify(getFirstWord(brideName));
  const groom = slugify(getFirstWord(groomName));
  const guest = slugify(guestName);
  return `${bride}-e-${groom}-convidam-${guest}-${guestId}`;
}

export function extractGuestIdFromSlug(slug: string): string {
  const parts = slug.split("-");
  return parts[parts.length - 1] || "";
}
