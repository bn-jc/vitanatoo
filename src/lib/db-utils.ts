import { Invitation, GalleryImage } from "@/lib/invitations";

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

export function toClientInvitation(dbInv: any): Invitation {
  return {
    ...dbInv,
    eventDate: dbInv.eventDate?.toISOString(),
    seatingRevealDate: dbInv.seatingRevealDate?.toISOString(),
    rsvpDeadlineDate: dbInv.rsvpDeadlineDate?.toISOString(),
    paidAt: dbInv.paidAt?.toISOString(),
    galleryImages: normalizeGalleryImages(safeJsonParse<unknown[]>(dbInv.galleryImages, [])),
    programItems: safeJsonParse(dbInv.programItems, []),
    registryItems: safeJsonParse(dbInv.registryItems, []),
    registryAccounts: safeJsonParse(dbInv.registryAccounts, []),
    customColors: safeJsonParse(dbInv.customColors, undefined),
  };
}

export function toDbInvitation(clientInv: Partial<Invitation>): any {
  const dbData: any = { ...clientInv };

  if (clientInv.eventDate) dbData.eventDate = new Date(clientInv.eventDate);
  if (clientInv.seatingRevealDate !== undefined) dbData.seatingRevealDate = clientInv.seatingRevealDate ? new Date(clientInv.seatingRevealDate) : null;
  if (clientInv.rsvpDeadlineDate !== undefined) dbData.rsvpDeadlineDate = clientInv.rsvpDeadlineDate ? new Date(clientInv.rsvpDeadlineDate) : null;

  // Use !== undefined so that empty arrays ([]) are correctly persisted
  if (clientInv.galleryImages !== undefined) dbData.galleryImages = JSON.stringify(clientInv.galleryImages);
  if (clientInv.programItems !== undefined) dbData.programItems = JSON.stringify(clientInv.programItems);
  if (clientInv.registryItems !== undefined) dbData.registryItems = JSON.stringify(clientInv.registryItems);
  if (clientInv.registryAccounts !== undefined) dbData.registryAccounts = JSON.stringify(clientInv.registryAccounts);
  if (clientInv.customColors !== undefined) dbData.customColors = clientInv.customColors ? JSON.stringify(clientInv.customColors) : null;

  // Remove id from update data
  delete dbData.id;
  delete dbData.userId;
  delete dbData.createdAt;
  delete dbData.updatedAt;
  // Payment fields are managed exclusively by the payment system
  delete dbData.isPaid;
  delete dbData.paidAt;
  delete dbData.tier;
  delete dbData.payment;
  delete dbData.gracePeriodInfo;

  return dbData;
}
