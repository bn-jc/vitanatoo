import { prisma } from "@/lib/db";
import { slugifyName } from "@/lib/slug";
import { randomCode } from "@/lib/random-code";

const MAX_ATTEMPTS = 10;

/**
 * Generates a slug for a guest: the slugified text plus a random code
 * (e.g. "ana-silva-yeuejhjs"), so a guest's link can't be guessed by someone
 * who knows a name on the list. `text` is the guest's name, or the custom
 * link the owner typed in; either way the code is added. Unique within the
 * invitation (`@@unique([invitationId, slug])` — guest URLs are scoped under
 * their invitation's own slug: `/{eventSlug}/{guestSlug}`); on the (very
 * unlikely) collision it simply draws a new code. Since there's always a
 * code, the result can never be the reserved "preview" segment.
 *
 * Existing guests keep the slug they already have (it's never regenerated
 * on rename), so links already shared keep working.
 *
 * `extraTaken` lets bulk import reserve slugs for guests earlier in the
 * same batch before they've been written to the database yet.
 */
export async function generateUniqueGuestSlug(
  invitationId: string,
  text: string,
  extraTaken?: Set<string>
): Promise<string> {
  const base = slugifyName(text);

  // A collision is about a 1-in-200-billion chance, so needing more than a
  // few draws means something is wrong; fail rather than loop forever.
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const candidate = `${base}-${randomCode()}`;
    const existing = extraTaken?.has(candidate)
      || await prisma.guest.findUnique({ where: { invitationId_slug: { invitationId, slug: candidate } }, select: { id: true } });

    if (!existing) {
      return candidate;
    }
  }
  throw new Error(`Could not find a free guest link for "${base}"`);
}
