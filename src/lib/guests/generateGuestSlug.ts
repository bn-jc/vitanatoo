import { prisma } from "@/lib/db";
import { slugifyName, GUEST_RESERVED_SLUGS } from "@/lib/slug";

/**
 * Generates a slug for a new guest, unique within their invitation
 * (`@@unique([invitationId, slug])` — a different invitation can have a
 * same-named guest without collision, since guest URLs are scoped under
 * their invitation's own slug: `/{eventSlug}/{guestSlug}`) and never
 * colliding with a reserved second-path-segment literal ("preview"). On
 * collision, appends "-2", "-3", etc. — e.g. a second "Ana Silva" within
 * the same invitation gets "ana-silva-2".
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
  let candidate = base;
  let suffix = 1;

  while (true) {
    const isReserved = GUEST_RESERVED_SLUGS.has(candidate);
    const isTakenLocally = extraTaken?.has(candidate) ?? false;
    const existing = isReserved || isTakenLocally
      ? true
      : await prisma.guest.findUnique({ where: { invitationId_slug: { invitationId, slug: candidate } }, select: { id: true } });

    if (!existing) {
      return candidate;
    }

    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}
