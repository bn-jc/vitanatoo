import { randomInt } from "crypto";
import { prisma } from "@/lib/db";
import { slugifyName, GUEST_RESERVED_SLUGS } from "@/lib/slug";

const SUFFIX_ALPHABET = "abcdefghijklmnopqrstuvwxyz";
export const GUEST_SLUG_SUFFIX_LENGTH = 8;

/** A random run of lowercase letters, e.g. "yeuejhjs" — what makes a guest's
 * link hard to guess from their name alone. */
export function randomSlugSuffix(length = GUEST_SLUG_SUFFIX_LENGTH): string {
  let suffix = "";
  for (let i = 0; i < length; i++) {
    suffix += SUFFIX_ALPHABET[randomInt(SUFFIX_ALPHABET.length)];
  }
  return suffix;
}

/**
 * Generates a slug for a new guest: their slugified name plus a random
 * suffix (e.g. "ana-silva-yeuejhjs"), so a guest's link can't be guessed
 * just by knowing a name on the list. Unique within their invitation
 * (`@@unique([invitationId, slug])` — guest URLs are scoped under their
 * invitation's own slug: `/{eventSlug}/{guestSlug}`); on the (very unlikely)
 * collision it simply draws a new suffix. Since the suffix is always there,
 * the result can never be a reserved second-path-segment literal
 * ("preview").
 *
 * Only auto-generated slugs get a suffix — a custom slug the owner typed in
 * is used as-is (see POST /api/guests), and existing guests keep the slug
 * they already have, so links already shared keep working.
 *
 * `extraTaken` lets bulk import reserve slugs for guests earlier in the
 * same batch before they've been written to the database yet.
 */
export async function generateUniqueGuestSlug(
  invitationId: string,
  name: string,
  extraTaken?: Set<string>
): Promise<string> {
  const base = slugifyName(name);

  while (true) {
    const candidate = `${base}-${randomSlugSuffix()}`;
    const isReserved = GUEST_RESERVED_SLUGS.has(candidate);
    const isTakenLocally = extraTaken?.has(candidate) ?? false;
    const existing = isReserved || isTakenLocally
      ? true
      : await prisma.guest.findUnique({ where: { invitationId_slug: { invitationId, slug: candidate } }, select: { id: true } });

    if (!existing) {
      return candidate;
    }
  }
}
