/**
 * The optional extras a couple can switch on for their invitation, all off
 * by default (see AGENTS.md §6): the calendar date, the program timeline, a
 * verse, a note under the programme, a dress code, a note from the couple, the seat map and the wax-seal cover.
 * Validation shared by PUT /api/invitations/[id].
 */

export const DATE_STYLES = ["text", "calendar"] as const;
export const PROGRAM_STYLES = ["list", "timeline"] as const;
/** The theme an invitation opens in; null = as before the setting existed. */
export const OPEN_THEMES = ["dark", "light", "device"] as const;
export type OpenTheme = typeof OPEN_THEMES[number];
export const INVITE_IMAGE_STYLES = ["card", "seal"] as const;
/** Where the closing photo goes: null = the very end, "messages" = just above the mural. */
export const CLOSING_PLACEMENTS = ["end", "messages"] as const;

export const VERSE_TEXT_MAX_LENGTH = 200;
export const VERSE_REF_MAX_LENGTH = 60;
export const COUPLE_NOTE_MAX_LENGTH = 400;
/** The note under the programme, a sentence or two. */
export const PROGRAM_NOTE_MAX_LENGTH = 200;
/** The dress code, one short line (e.g. "Smart Casual"). */
export const DRESS_CODE_MAX_LENGTH = 80;
/** The words under the closing photo (ClosingPhoto.tsx). */
export const CLOSING_TEXT_MAX_LENGTH = 400;
/** Its sign-off, one line. */
export const CLOSING_SIGNATURE_MAX_LENGTH = 80;
export const DIRECTIONS_MAX_LENGTH = 140;
/** The gift list's shop, a WhatsApp template variable (one line). */
export const REGISTRY_STORE_MAX_LENGTH = 80;

/** null (follow the default) or one of `allowed`. */
export function isOptionalChoice<T extends string>(value: unknown, allowed: readonly T[]): value is T | null {
  return value === null || (typeof value === "string" && (allowed as readonly string[]).includes(value));
}

/** null, or a string of at most `max` characters once trimmed. */
export function isOptionalText(value: unknown, max: number): value is string | null {
  return value === null || (typeof value === "string" && value.trim().length <= max);
}
