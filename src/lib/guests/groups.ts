import { isBirthday } from "@/lib/invitation-types";
import type { Guest, GuestGroup } from "@/lib/invitations";

/** Offered as one-click suggestions in the group manager. Nothing is
 * created automatically — the owner picks which ones they want (and can
 * rename or delete them), so an invitation never gets groups it didn't ask for. */
export const DEFAULT_GUEST_GROUP_NAMES = [
  "Família da Noiva",
  "Família do Noivo",
  "Amigos da Noiva",
  "Amigos do Noivo",
  "Trabalho",
] as const;

/** The same for a birthday, which has no bride's or groom's side. */
export const BIRTHDAY_GUEST_GROUP_NAMES = ["Família", "Amigos", "Escola", "Vizinhos", "Trabalho"] as const;

/** The group names to suggest for this type of event; the first is also the example in the hints. */
export function suggestedGroupNames(inv: { type?: string | null } | null | undefined): readonly string[] {
  return isBirthday(inv) ? BIRTHDAY_GUEST_GROUP_NAMES : DEFAULT_GUEST_GROUP_NAMES;
}

export const GUEST_GROUP_NAME_MAX = 60;

/** Label for guests with no group, used by the filter, stats and print list. */
export const UNGROUPED_LABEL = "Sem grupo";

/** Filter value meaning "guests with no group" (group ids are cuids, so it can't collide). */
export const UNGROUPED_FILTER = "__none__";

/** Trims and validates a group name. Returns the cleaned name or an error message. */
export function validateGroupName(raw: unknown): { name: string } | { error: string } {
  const name = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ") : "";
  if (name.length < 1 || name.length > GUEST_GROUP_NAME_MAX) {
    return { error: `O nome do grupo deve ter entre 1 e ${GUEST_GROUP_NAME_MAX} caracteres.` };
  }
  return { name };
}

/** Case-insensitive name comparison — "amigos" and "Amigos" are the same group. */
export function sameGroupName(a: string, b: string): boolean {
  return a.localeCompare(b, "pt-PT", { sensitivity: "base" }) === 0;
}

/** Whether `guest` passes a group filter: "ALL", UNGROUPED_FILTER, or a group id. */
export function matchesGroupFilter(guest: Pick<Guest, "groupId">, groupFilter: string): boolean {
  if (groupFilter === "ALL") return true;
  if (groupFilter === UNGROUPED_FILTER) return !guest.groupId;
  return guest.groupId === groupFilter;
}

export interface GuestGroupSection<G extends Pick<Guest, "groupId"> = Guest> {
  /** Group id, or UNGROUPED_FILTER for the "Sem grupo" section. */
  key: string;
  name: string;
  guests: G[];
}

/**
 * Splits `guests` into one section per group, in `groups` order, with the
 * ungrouped guests last. A guest whose groupId points at a group that no
 * longer exists counts as ungrouped. Empty sections are dropped. Guests keep
 * their order within each section.
 */
export function groupGuestsByGroup<G extends Pick<Guest, "groupId">>(
  guests: G[],
  groups: Pick<GuestGroup, "id" | "name">[]
): GuestGroupSection<G>[] {
  const byGroup = new Map<string, G[]>(groups.map((g) => [g.id, []]));
  const ungrouped: G[] = [];
  for (const guest of guests) {
    const bucket = guest.groupId ? byGroup.get(guest.groupId) : undefined;
    if (bucket) bucket.push(guest);
    else ungrouped.push(guest);
  }
  const sections: GuestGroupSection<G>[] = groups
    .map((g) => ({ key: g.id, name: g.name, guests: byGroup.get(g.id) ?? [] }))
    .filter((s) => s.guests.length > 0);
  if (ungrouped.length > 0) sections.push({ key: UNGROUPED_FILTER, name: UNGROUPED_LABEL, guests: ungrouped });
  return sections;
}
