import { formatPhoneNumber } from "./phone";

/**
 * Which role this deployment plays — see docs/PLAN-per-customer-deployments.md.
 *
 * - "couple" (default): one couple's wedding instance on
 *   `<couple>.vitana.rsvp`. Full app (dashboard, invites, API); the root page
 *   is a minimal "use your personal link" page; nothing is indexed.
 * - "marketing": the brand site on `vitana.rsvp`. Only the public pages
 *   (landing, demos, templates, terms) — everything else 404s in
 *   src/proxy.ts — and no database at all.
 * - "platform": the shared app on `vitana.rsvp`, for every customer at once:
 *   the brand pages of "marketing" plus the full app, with a database. Each
 *   customer has a handle, and their links are /{handle}/{event}/{guest}
 *   (src/lib/customer-handle.ts). Accounts are created by us
 *   (scripts/create-customer.ts); there's no signup.
 *
 * Server-only (read at request time from `INSTANCE_MODE`); client components
 * get it via InstanceContext.
 */
export type InstanceMode = "couple" | "marketing" | "platform";

export function getInstanceMode(): InstanceMode {
  const mode = process.env.INSTANCE_MODE?.trim().toLowerCase();
  return mode === "marketing" || mode === "platform" ? mode : "couple";
}

export function isMarketingInstance(): boolean {
  return getInstanceMode() === "marketing";
}

export function isPlatformInstance(): boolean {
  return getInstanceMode() === "platform";
}

/** Whether this deployment is vitana.rsvp itself (the brand pages, indexed),
 * with ("platform") or without ("marketing") the app. Pure, for the client too. */
export function isBrandSite(mode: InstanceMode): boolean {
  return mode === "marketing" || mode === "platform";
}

export interface SalesContact {
  /** Digits only, international format without "+" (wa.me format), or null. */
  whatsapp: string | null;
  /** Our other WhatsApp numbers, same format, listed wherever the numbers are written out. */
  otherWhatsapps?: string[];
  email: string | null;
}

/** Vitana's own WhatsApp numbers: the contact on vitana.rsvp unless SALES_WHATSAPP says otherwise. */
export const VITANA_WHATSAPPS = "258862964808,258846160371";

/**
 * Where the brand site's contact links point. SALES_WHATSAPP takes one number
 * or several separated by commas (the first is where the buttons go); a
 * Mozambican one may leave out the 258. Unset, the brand site uses Vitana's
 * own numbers; a couple's instance has none.
 */
export function getSalesContact(): SalesContact {
  const parse = (list: string) => list.split(",").map(formatPhoneNumber).filter(Boolean);
  let numbers = parse(process.env.SALES_WHATSAPP || "");
  if (!numbers.length && isBrandSite(getInstanceMode())) numbers = parse(VITANA_WHATSAPPS);
  const email = (process.env.SALES_EMAIL || "").trim();
  return { whatsapp: numbers[0] ?? null, otherWhatsapps: numbers.slice(1), email: email || null };
}

export interface SalesWhatsAppNumber {
  /** As people read it: "+258 86 296 4808". */
  label: string;
  href: string;
}

/** Every WhatsApp number of ours, to write out, each opening a chat with the message pre-filled. */
export function salesWhatsAppNumbers(contact: SalesContact, message: string): SalesWhatsAppNumber[] {
  if (!contact.whatsapp) return [];
  return [contact.whatsapp, ...(contact.otherWhatsapps ?? [])].map((n) => ({
    label: `+${n.replace(/^258(\d{2})(\d{3})(\d{4})$/, "258 $1 $2 $3")}`,
    href: `https://wa.me/${n}?text=${encodeURIComponent(message)}`,
  }));
}

/**
 * A contact link carrying a pre-filled message — WhatsApp when configured,
 * else mailto:, else null (caller hides the CTA). Pure so client components
 * can call it with the SalesContact they got from InstanceContext.
 */
export function buildSalesContactUrl(contact: SalesContact, message: string): string | null {
  if (contact.whatsapp) return `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(message)}`;
  if (contact.email) return `mailto:${contact.email}?subject=${encodeURIComponent("Vitana.rsvp")}&body=${encodeURIComponent(message)}`;
  return null;
}

/**
 * The pre-filled message behind the landing page's contact CTA. Visitors who
 * arrived through a "made with Vitana" link on a real invitation
 * (`utm_source=invite`, see buildVitanaReferralUrl) say so, so we can tell
 * referrals apart in the WhatsApp inbox too, not just in PostHog.
 */
export function getLandingContactMessage(utmSource?: string | null): string {
  if (utmSource === "invite") return "Olá! Vi um convite feito com o Vitana.rsvp e gostaria de um assim.";
  return "Olá! Gostaria de saber mais sobre os convites do Vitana.rsvp.";
}
