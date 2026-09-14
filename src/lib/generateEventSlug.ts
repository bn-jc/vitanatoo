import { prisma } from "@/lib/db";
import { slugifyName, RESERVED_SLUGS } from "@/lib/slug";

/**
 * Generates a slug for an invitation, unique across every invitation
 * (the first path segment of every guest link: `/{eventSlug}/{guestSlug}`)
 * and never colliding with a reserved top-level route or demo slug. On
 * collision, appends "-2", "-3", etc. — e.g. a second invitation titled
 * "Casamento" gets "casamento-2".
 *
 * `excludeInvitationId` lets an edit to an invitation's own slug check
 * uniqueness against every OTHER invitation without colliding with itself.
 */
export async function generateUniqueEventSlug(
  name: string,
  excludeInvitationId?: string
): Promise<string> {
  const base = slugifyName(name, "convite");
  let candidate = base;
  let suffix = 1;

  while (true) {
    const isReserved = RESERVED_SLUGS.has(candidate);
    const existing = isReserved
      ? true
      : await prisma.invitation.findUnique({
          where: { slug: candidate },
          select: { id: true },
        }).then(found => found && found.id !== excludeInvitationId);

    if (!existing) {
      return candidate;
    }

    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}
