import type { Invitation, ProgramItem } from "@/lib/invitations";

/** Nothing on the invitation says where the event is. */
export function isMissingPlace(inv: Pick<Invitation, "location" | "programItems">): boolean {
  return !inv.location?.trim() && !(inv.programItems ?? []).some((item) => item.location?.trim() || item.map?.trim());
}

/** Worth publishing: it says where, and someone is invited. Before that
 * "Publicar" is there, but doesn't call out for it. */
export function readyToPublish(inv: Pick<Invitation, "location" | "programItems">, guests: readonly unknown[]): boolean {
  return guests.length > 0 && !isMissingPlace(inv);
}

/** The invitation with its place set, on every moment of the programme that
 * has none of its own too (each one links to the map), and the moments in the
 * order of their hours: the civil ceremony may come before the church or after. */
export function withPlace(place: string, items: ProgramItem[]): Pick<Invitation, "location" | "programItems"> {
  const location = place.trim();
  const inOrder = [...items].sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
  return { location, programItems: inOrder.map((item) => (item.location?.trim() || item.map?.trim() ? item : { ...item, location })) };
}
