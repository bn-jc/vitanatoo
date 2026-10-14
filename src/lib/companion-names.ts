/**
 * The names of the others in a guest's party (Guest.companionNames), typed
 * by the guest on the RSVP form when the couple turns on
 * Invitation.askCompanionNames. Stored as a JSON array of strings; a guest
 * invited for `count` people can name up to `count - 1` others.
 */

import { peopleComing } from "./guests/attending";

export const COMPANION_NAME_MAX_LENGTH = 100;

/** The stored names, or [] for none or anything malformed. */
export function parseCompanionNames(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n): n is string => typeof n === "string" && n.trim() !== "") : [];
  } catch {
    return [];
  }
}

/**
 * What to store for the names sent: a JSON string, null when they're all
 * blank, or undefined when the input isn't a list of at most `count - 1`
 * short strings. Takes the list itself (the guest's RSVP form) or the
 * stored JSON shape, or null (the owner's guest drawer). Blank entries are
 * dropped.
 */
export function serializeCompanionNames(input: unknown, count: number): string | null | undefined {
  if (input === null || input === "") return null;
  if (typeof input === "string") {
    try {
      input = JSON.parse(input);
    } catch {
      return undefined;
    }
  }
  if (!Array.isArray(input) || input.some((n) => typeof n !== "string")) return undefined;
  const names = (input as string[]).map((n) => n.trim()).filter(Boolean);
  if (names.length > Math.max(count - 1, 0)) return undefined;
  if (names.some((n) => n.length > COMPANION_NAME_MAX_LENGTH)) return undefined;
  return names.length ? JSON.stringify(names) : null;
}

/**
 * "com Rui, Sara e Tó": the names for a line under the guest's own. Past
 * `shown` names it ends "e mais N" (the guest list); leave `shown` out for
 * every name (the printed list). Null when there are none.
 */
export function companionsLine(raw: string | null | undefined, shown = Infinity): string | null {
  const names = parseCompanionNames(raw);
  if (!names.length) return null;
  const listed = names.slice(0, shown);
  const more = names.length - listed.length;
  const parts = more > 0 ? [...listed, `mais ${more}`] : listed;
  const text = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
  return `com ${text}`;
}

/**
 * Coming with others, not declined, and not all of them named yet: one name
 * per other person coming, fewer when they confirmed for fewer
 * (Guest.attendingCount).
 */
export function isMissingCompanionNames(guest: { count: number; status: string; attendingCount?: number | null; companionNames?: string | null }): boolean {
  const others = peopleComing(guest) - 1;
  return others > 0 && guest.status !== "DECLINED" && parseCompanionNames(guest.companionNames).length < others;
}

/**
 * Fills the messages' {{acompanhantes}} placeholder: "com Rui e Sara", or
 * nothing (with the space before it) when no names are given, so "Contamos
 * contigo {{acompanhantes}}!" reads "Contamos contigo!".
 */
export function fillCompanionsPlaceholder(text: string, raw: string | null | undefined): string {
  const line = companionsLine(raw);
  return text.replace(/( ?)\{\{acompanhantes\}\}/g, (_match, space: string) => (line ? space + line : ""));
}
