/**
 * A user can own several invitations (e.g. a two-day wedding: "Sábado" and
 * "Domingo"), each with its own guest list. Guest-facing invite URLs are
 * therefore two levels deep: `/{event-slug}/{guest-slug}` — see
 * src/app/[eventSlug]/[guestSlug]/page.tsx. `Invitation.slug` is generated
 * once from the invitation's title when it's created (see
 * generateUniqueEventSlug() in src/lib/generateEventSlug.ts) and is
 * editable afterwards in Settings > Avançado. `Guest.slug` is generated
 * once from the guest's name plus a random suffix ("ana-silva-yeuejhjs") when
 * the guest is created, so links can't be guessed from a name — see
 * generateUniqueGuestSlug() in src/lib/guests/generateGuestSlug.ts (the
 * DB-aware half of this, kept server-only since it needs to check for
 * collisions) — and is unique per invitation, not globally, since two
 * different invitations can have same-named guests. Neither slug changes
 * on rename, so links already shared (WhatsApp, SMS, printed cards) keep
 * working.
 */

import { DEMO_INVITATIONS, DEMO_SLUG_REDIRECTS } from "./invitations";

/** Top-level route segments this app already owns, plus every demo slug
 * in DEMO_INVITATIONS (and every old one in DEMO_SLUG_REDIRECTS) — a generated/edited event slug must never collide
 * with one of these, or that invitation would be unreachable (shadowed by
 * the static route, or by the demo special-case handling in
 * [eventSlug]/page.tsx). */
export const RESERVED_SLUGS = new Set([
  "api", "dashboard", "favicon.ico", "invite", "login", "onboarding",
  "opengraph-image", "robots.txt", "sitemap.xml", "templates", "terms",
  "demos", "preview", "_next", "ingest", "og",
  ...Object.keys(DEMO_INVITATIONS),
  ...Object.keys(DEMO_SLUG_REDIRECTS),
]);

/** A guest slug is the second path segment (`/{eventSlug}/{guestSlug}`),
 * so it only needs to dodge the one literal that's special-cased at that
 * position — the owner's own "preview" link — not the top-level
 * RESERVED_SLUGS above. */
export const GUEST_RESERVED_SLUGS = new Set(["preview"]);

const COMBINING_DIACRITICS = /[̀-ͯ]/g;

/**
 * Converts a name into a URL-safe slug: lowercased, diacritics stripped,
 * non-alphanumeric runs collapsed to a single hyphen, leading/trailing
 * hyphens trimmed. Does NOT guarantee uniqueness — see
 * generateUniqueGuestSlug()/generateUniqueEventSlug() for that.
 */
export function slugifyName(name: string, fallback = "convidado"): string {
  const base = name
    .normalize("NFD")
    .replace(COMBINING_DIACRITICS, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return base || fallback;
}
