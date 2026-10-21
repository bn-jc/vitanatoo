/**
 * Who to tick off at the door for one guest entry (the printed "Lista da
 * Porta"): the guest, then everyone coming with them — by name where the
 * guest or the couple gave one (Guest.companionNames), the rest as unnamed
 * places, so every person who'll walk in has a box to tick.
 */

import { parseCompanionNames } from "@/lib/companion-names";
import { peopleComing } from "./attending";

export interface DoorParty {
  /** False for a guest who said they won't come: no companions to tick. */
  coming: boolean;
  /** People expected through the door for this entry, the guest included. */
  people: number;
  /** Companions named, at most `people - 1`. */
  named: string[];
  /** Companions coming without a name yet. */
  unnamed: number;
}

export function doorParty(guest: { count: number; status: string; attendingCount?: number | null; companionNames?: string | null }): DoorParty {
  if (guest.status === "DECLINED") return { coming: false, people: 0, named: [], unnamed: 0 };
  const people = peopleComing(guest);
  const others = Math.max(people - 1, 0);
  const named = parseCompanionNames(guest.companionNames).slice(0, others);
  return { coming: true, people: Math.max(people, 1), named, unnamed: others - named.length };
}

export interface DoorTotals {
  invites: number;
  /** People expected: everyone not declined, as many as are coming. */
  people: number;
  confirmed: number;
  pending: number;
  declined: number;
}

export function doorTotals(guests: { count: number; status: string; attendingCount?: number | null }[]): DoorTotals {
  const totals: DoorTotals = { invites: guests.length, people: 0, confirmed: 0, pending: 0, declined: 0 };
  for (const g of guests) {
    if (g.status === "DECLINED") totals.declined++;
    else {
      totals.people += peopleComing(g);
      if (g.status === "CONFIRMED") totals.confirmed++;
      else totals.pending++;
    }
  }
  return totals;
}

/** The letter a name is filed under ("Á" with "A"), or "#" for anything else. */
export function nameInitial(name: string): string {
  const first = name.trim().normalize("NFD").replace(/[̀-ͯ]/g, "").charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : "#";
}

export type DoorEntry<G> =
  | { kind: "guest"; name: string; guest: G }
  /** A companion filed under their own name, pointing to who they come with. */
  | { kind: "pointer"; name: string; guest: G };

/**
 * The door list in name order: every guest, plus a pointer for each named
 * companion of a guest who's coming, so they can be found by their own name
 * as well as under the guest's.
 */
export function doorEntries<G extends { name: string; count: number; status: string; attendingCount?: number | null; companionNames?: string | null }>(guests: G[]): DoorEntry<G>[] {
  const entries: DoorEntry<G>[] = [];
  for (const guest of guests) {
    entries.push({ kind: "guest", name: guest.name, guest });
    for (const name of doorParty(guest).named) entries.push({ kind: "pointer", name, guest });
  }
  return entries.sort((a, b) => a.name.localeCompare(b.name, "pt-PT"));
}
