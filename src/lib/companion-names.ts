/**
 * The names of the others in a guest's party (Guest.companionNames), typed
 * by the guest on the RSVP form when the couple turns on
 * Invitation.askCompanionNames. Stored as a JSON array of strings; a guest
 * invited for `count` people can name up to `count - 1` others.
 */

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
