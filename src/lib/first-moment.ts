import type { Invitation, ProgramItem } from "@/lib/invitations";

type Moment = Pick<ProgramItem, "title" | "time" | "location" | "map">;

/** Where a map should open for a moment of the day: the owner's own link, else a search for the place. */
export function momentMapUrl(moment: Pick<ProgramItem, "location" | "map">): string | null {
  if (moment.map) return moment.map;
  return moment.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(moment.location)}` : null;
}

/** Where to be first, and when, for a guest who just confirmed: null while there's no programme on show. */
export function firstMoment(inv: Pick<Invitation, "showProgram" | "programItems">): Moment | null {
  if (!inv.showProgram) return null;
  return inv.programItems?.find((item) => item.time?.trim() || item.location?.trim()) ?? null;
}

/** A place that's only a city says nothing on a map. */
const CITIES = new Set(["maputo", "matola", "xai-xai", "inhambane", "maxixe", "beira", "chimoio", "tete", "quelimane", "nampula", "nacala", "pemba", "lichinga"]);

/**
 * The map behind the invitation's place: when that's only the city, or the
 * programme has the same place in full, the first moment's own.
 */
export function placeMapUrl(inv: Pick<Invitation, "showProgram" | "programItems" | "location">): string | null {
  const place = inv.location?.trim();
  if (!place) return null;
  const key = place.toLocaleLowerCase("pt-PT");
  const items = inv.showProgram ? (inv.programItems ?? []).filter((item) => item.location?.trim()) : [];
  const same = items.find((item) => item.location.toLocaleLowerCase("pt-PT").includes(key)) ?? (CITIES.has(key.split(",")[0].trim()) ? items[0] : undefined);
  return momentMapUrl(same ?? { location: place, map: "" });
}
