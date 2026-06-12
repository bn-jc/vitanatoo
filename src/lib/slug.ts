export function slugify(text: string): string {
  return text
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_")           // replace spaces with _
    .replace(/[^\w\_]+/g, "")       // remove all non-word chars except underscores
    .replace(/\_\_+/g, "_");        // replace multiple _ with single _
}

export function getFirstWord(name: string): string {
  return name.trim().split(/\s+/)[0] || "";
}

export function generateSlugPath(brideName: string, groomName: string, guestName: string, guestId: string): string {
  const bride = slugify(getFirstWord(brideName));
  const groom = slugify(getFirstWord(groomName));
  const guest = slugify(guestName); // full name, spaces replaced with underscores
  const uuid8 = guestId.substring(0, 8);
  return `/convite/${groom}_e_${bride}_${uuid8}/convidam/${guest}_${uuid8}`;
}

export function extractGuestIdFromSlug(guestParam: string): string {
  const parts = guestParam.split("_");
  return parts[parts.length - 1] || "";
}
