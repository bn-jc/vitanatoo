import { DEMO_INVITATIONS, DEMO_SLUG_REDIRECTS } from "@/lib/demo-invitations";

/**
 * A customer's handle on the shared app (INSTANCE_MODE=platform): the first
 * part of every link of theirs, vitana.rsvp/{handle}/{event}/{guest}. On a
 * couple's own instance there is none, and links stay /{event}/{guest}.
 */

/** Top-level paths of the app itself, which no customer may take. */
const RESERVED = new Set([
  "api", "dashboard", "login", "onboarding", "demos", "templates", "terms", "og", "ingest",
  "admin", "conta", "ajuda", "precos", "sobre", "contacto", "privacidade", "criar-conta", "criar-convite", "_next", "static", "public",
  "favicon.ico", "robots.txt", "sitemap.xml", "opengraph-image", "vitana", "www",
]);

export const HANDLE_MIN_LENGTH = 2;
export const HANDLE_MAX_LENGTH = 40;

/** Why `handle` can't be a customer's handle, or null when it can. */
export function handleProblem(handle: string): string | null {
  if (handle.length < HANDLE_MIN_LENGTH || handle.length > HANDLE_MAX_LENGTH) {
    return `O nome no link deve ter entre ${HANDLE_MIN_LENGTH} e ${HANDLE_MAX_LENGTH} caracteres.`;
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(handle)) {
    return "Use só letras minúsculas sem acentos, números e hífenes (ex.: ayla, luy-e-ben).";
  }
  if (RESERVED.has(handle) || handle.startsWith("demo") || Object.hasOwn(DEMO_INVITATIONS, handle) || Object.hasOwn(DEMO_SLUG_REDIRECTS, handle)) {
    return "Este nome está reservado pelo Vitana.rsvp.";
  }
  return null;
}

interface Linkable {
  slug?: string | null;
  /** The owner's handle (Invitation.ownerHandle); none on a couple's instance. */
  ownerHandle?: string | null;
}

/** The invitation's part of every link, without slashes: "ayla/aniversario-da-ayla", or "aniversario-da-ayla" with no handle. */
export function eventPathSegment(inv: Linkable): string {
  const handle = inv.ownerHandle?.trim();
  return handle ? `${handle}/${inv.slug ?? ""}` : `${inv.slug ?? ""}`;
}

/** A guest's own link, from the site's root: "/ayla/aniversario-da-ayla/rui-matola-xkqpzrtm". */
export function guestPath(inv: Linkable, guestSlug: string | null | undefined): string {
  return `/${eventPathSegment(inv)}/${guestSlug ?? ""}`;
}
