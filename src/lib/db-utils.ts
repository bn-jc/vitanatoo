import type { Invitation as PrismaInvitation } from "@prisma/client";
import { Invitation, GalleryImage, LyricLine } from "@/lib/invitations";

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
        const { url, caption } = item as { url: string; caption?: unknown };
        return { url, caption: typeof caption === "string" ? caption : undefined };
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
    rsvpDeadlineDate: dbInv.rsvpDeadlineDate?.toISOString(),
    galleryImages: normalizeGalleryImages(safeJsonParse<unknown[]>(dbInv.galleryImages, [])),
    programItems: safeJsonParse(dbInv.programItems, []),
    lyrics: safeJsonParse<LyricLine[]>(dbInv.lyrics, []),
    registryItems: safeJsonParse(dbInv.registryItems, []),
    registryAccounts: safeJsonParse(dbInv.registryAccounts, []),
    customColors: safeJsonParse(dbInv.customColors, undefined),
    countdownRecipientPhones: safeJsonParse<string[]>(dbInv.countdownRecipientPhones, []),
  } as unknown as Invitation;
}

export function toDbInvitation(clientInv: Partial<Invitation>): Record<string, unknown> {
  const dbData: Record<string, unknown> = { ...clientInv };

  if (clientInv.eventDate) dbData.eventDate = new Date(clientInv.eventDate);
  if (clientInv.seatingRevealDate !== undefined) dbData.seatingRevealDate = clientInv.seatingRevealDate ? new Date(clientInv.seatingRevealDate) : null;
  if (clientInv.rsvpDeadlineDate !== undefined) dbData.rsvpDeadlineDate = clientInv.rsvpDeadlineDate ? new Date(clientInv.rsvpDeadlineDate) : null;

  // Use !== undefined so that empty arrays ([]) are correctly persisted
  if (clientInv.galleryImages !== undefined) dbData.galleryImages = JSON.stringify(clientInv.galleryImages);
  if (clientInv.programItems !== undefined) dbData.programItems = JSON.stringify(clientInv.programItems);
  if (clientInv.lyrics !== undefined) dbData.lyrics = JSON.stringify(clientInv.lyrics);
  if (clientInv.registryItems !== undefined) dbData.registryItems = JSON.stringify(clientInv.registryItems);
  if (clientInv.registryAccounts !== undefined) dbData.registryAccounts = JSON.stringify(clientInv.registryAccounts);
  if (clientInv.customColors !== undefined) dbData.customColors = clientInv.customColors ? JSON.stringify(clientInv.customColors) : null;
  if (clientInv.countdownRecipientPhones !== undefined) dbData.countdownRecipientPhones = JSON.stringify(clientInv.countdownRecipientPhones);

  // Remove id from update data
  delete dbData.id;
  delete dbData.userId;
  delete dbData.createdAt;
  delete dbData.updatedAt;

  return dbData;
}
