import type { Invitation as PrismaInvitation, Guest as PrismaGuest } from "@prisma/client";
import { Invitation, Guest, GalleryImage, LyricLine } from "@/lib/invitations";
import { isCoverFocus } from "@/lib/cover-focus";

/**
 * The part of a guest record anyone holding that guest's invite link may see:
 * what the invite shows back to them (name, party size, RSVP status, table,
 * personal message). Never the phone number or message history. Returned by
 * the public GET /api/guests/[id] and passed straight into the guest's own
 * invite page, so both always expose exactly the same fields.
 */
export function toPublicGuest(dbGuest: PrismaGuest): Guest {
  return {
    id: dbGuest.id,
    invitationId: dbGuest.invitationId,
    name: dbGuest.name,
    status: dbGuest.status as Guest["status"],
    count: dbGuest.count,
    createdAt: dbGuest.createdAt.toISOString(),
    tableId: dbGuest.tableId,
    message: dbGuest.message,
    companionNames: dbGuest.companionNames,
    attendingCount: dbGuest.attendingCount,
  };
}

/** Safe JSON parse — returns fallback instead of throwing on malformed data. */
function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Normalizes gallery images to the {url, caption} shape. Invitations saved
 * before captions existed have galleryImages as a plain string[] in the DB —
 * wrap those as objects instead of dropping them.
 */
function normalizeGalleryImages(raw: unknown[]): GalleryImage[] {
  return raw
    .map((item): GalleryImage | null => {
      if (typeof item === "string") return { url: item };
      if (item && typeof item === "object" && typeof (item as { url?: unknown }).url === "string") {
        const { url, caption, focus } = item as { url: string; caption?: unknown; focus?: unknown };
        return {
          url,
          caption: typeof caption === "string" ? caption : undefined,
          ...(typeof focus === "string" && isCoverFocus(focus) ? { focus } : {}),
        };
      }
      return null;
    })
    .filter((img): img is GalleryImage => img !== null);
}

export function toClientInvitation(dbInv: PrismaInvitation): Invitation {
  // Prisma's nullable columns type as `T | null`; the hand-written client
  // Invitation type uses `T | undefined` for the same optional fields. This
  // function's whole job is bridging that (plus JSON-parsing the stringified
  // fields below), so the final shape is asserted once here rather than
  // reconciling null-vs-undefined field-by-field across the ~60 shared props.
  return {
    ...dbInv,
    eventDate: dbInv.eventDate?.toISOString(),
    seatingRevealDate: dbInv.seatingRevealDate?.toISOString(),
    registryRevealDate: dbInv.registryRevealDate?.toISOString(),
    rsvpDeadlineDate: dbInv.rsvpDeadlineDate?.toISOString(),
    galleryImages: normalizeGalleryImages(safeJsonParse<unknown[]>(dbInv.galleryImages, [])),
    programItems: safeJsonParse(dbInv.programItems, []),
    lyrics: safeJsonParse<LyricLine[]>(dbInv.lyrics, []),
    registryItems: safeJsonParse(dbInv.registryItems, []),
    registryAccounts: safeJsonParse(dbInv.registryAccounts, []),
    customColors: safeJsonParse(dbInv.customColors, undefined),
  } as unknown as Invitation;
}

/**
 * Strips what only the owner should see from an invitation sent to anyone
 * else (the invite page's data and the public GET /api/invitations/[id]):
 * the preview link's code, which would otherwise let any guest open the
 * preview, and the plan it has.
 */
export function hideOwnerOnlyFields(inv: Invitation, isOwner: boolean): Invitation {
  if (isOwner) return inv;
  const rest = { ...inv };
  for (const field of SERVER_SET_FIELDS) delete rest[field];
  return { ...rest, previewCode: null };
}

/**
 * An event's plan and what follows from it (src/lib/plan-limits.ts): set by us
 * or by the server, never taken from a request, copied with an invitation or
 * sent to guests.
 */
export const SERVER_SET_FIELDS = [
  "planId", "planGrantedAt", "extraGuests", "extraDateOfId", "oldTerms", "publishedAt", "deletionWarnedAt",
] as const satisfies readonly (keyof Invitation)[];

/** Every relation of the Invitation model (db-utils.test.ts checks none is missing). */
export const INVITATION_RELATIONS = [
  "plan", "extraDateOf", "extraDates", "user", "guests", "messages", "tables", "guestGroups", "sentMessages", "queuedRsvpReplies", "formerHandles",
] as const;

export function toDbInvitation(clientInv: Partial<Invitation>): Record<string, unknown> {
  const dbData: Record<string, unknown> = { ...clientInv };

  if (clientInv.eventDate) dbData.eventDate = new Date(clientInv.eventDate);
  if (clientInv.seatingRevealDate !== undefined) dbData.seatingRevealDate = clientInv.seatingRevealDate ? new Date(clientInv.seatingRevealDate) : null;
  if (clientInv.registryRevealDate !== undefined) dbData.registryRevealDate = clientInv.registryRevealDate ? new Date(clientInv.registryRevealDate) : null;
  if (clientInv.rsvpDeadlineDate !== undefined) dbData.rsvpDeadlineDate = clientInv.rsvpDeadlineDate ? new Date(clientInv.rsvpDeadlineDate) : null;

  // Use !== undefined so that empty arrays ([]) are correctly persisted
  if (clientInv.galleryImages !== undefined) dbData.galleryImages = JSON.stringify(clientInv.galleryImages);
  if (clientInv.programItems !== undefined) dbData.programItems = JSON.stringify(clientInv.programItems);
  if (clientInv.lyrics !== undefined) dbData.lyrics = JSON.stringify(clientInv.lyrics);
  if (clientInv.registryItems !== undefined) dbData.registryItems = JSON.stringify(clientInv.registryItems);
  if (clientInv.registryAccounts !== undefined) dbData.registryAccounts = JSON.stringify(clientInv.registryAccounts);
  if (clientInv.customColors !== undefined) dbData.customColors = clientInv.customColors ? JSON.stringify(clientInv.customColors) : null;

  // Remove id from update data
  delete dbData.id;
  delete dbData.userId;
  delete dbData.createdAt;
  delete dbData.updatedAt;
  // Set by the server at creation only (see src/lib/random-code.ts), never
  // taken from a request body.
  delete dbData.previewCode;
  delete dbData.ownerHandle;
  for (const field of SERVER_SET_FIELDS) delete dbData[field];
  // The records it's linked to: Prisma would write through them (its owner's
  // account, its plan's limits), so nothing under these names is ever kept.
  for (const relation of INVITATION_RELATIONS) delete dbData[relation];

  return dbData;
}
