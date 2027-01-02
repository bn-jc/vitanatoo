import type { Invitation, ProgramItem } from "@/lib/invitations";

/** Nothing on the invitation says where the event is. */
export function isMissingPlace(inv: Pick<Invitation, "location" | "programItems">): boolean {
  return !inv.location?.trim() && !(inv.programItems ?? []).some((item) => item.location?.trim() || item.map?.trim());
}

/** "Capítulo 1: A Chegada" is how the storybook template writes it; to its owner it's only "A Chegada". */
export const momentName = (title: string) => title.replace(/^Capítulo \d+: /, "");

/** When and where guests will be told to come, to check before publishing: the
 * hours start as the template's guess. One line per moment shown, then the place, said once when it's the same for all. */
export function scheduleCheck(inv: Pick<Invitation, "location" | "programItems" | "showProgram">): { question: string; rows: { time: string; title: string; place: string }[] } {
  const place = inv.location?.trim() ?? "";
  const items = inv.showProgram === false ? [] : (inv.programItems ?? []);
  if (!items.length) return { question: place ? "O local está certo?" : "Falta dizer o local.", rows: place ? [{ time: "", title: place, place: "" }] : [] };
  const places = items.map((item) => item.location?.trim() || place);
  const same = places.every((p) => p === places[0]);
  return {
    question: isMissingPlace(inv) ? "As horas estão certas? Falta dizer o local." : "As horas e o local estão certos?",
    rows: [
      ...items.map((item, i) => ({ time: item.time?.trim() ?? "", title: momentName(item.title), place: same ? "" : places[i] })),
      ...(same && places[0] ? [{ time: "", title: places[0], place: "" }] : []),
    ],
  };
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
