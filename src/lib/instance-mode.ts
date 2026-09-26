/**
 * Which role this deployment plays — see docs/PLAN-per-customer-deployments.md.
 *
 * - "couple" (default): one couple's wedding instance on
 *   `<couple>.vitana.rsvp`. Full app (dashboard, invites, API); the root page
 *   is a minimal "use your personal link" page; nothing is indexed.
 * - "marketing": the brand site on `vitana.rsvp`. Only the public pages
 *   (landing, demos, templates, terms) — everything else 404s in
 *   src/proxy.ts — and no database at all.
 *
 * Server-only (read at request time from `INSTANCE_MODE`); client components
 * get it via InstanceContext.
 */
export type InstanceMode = "couple" | "marketing";

export function getInstanceMode(): InstanceMode {
  return process.env.INSTANCE_MODE?.trim().toLowerCase() === "marketing" ? "marketing" : "couple";
}

export function isMarketingInstance(): boolean {
  return getInstanceMode() === "marketing";
}

export interface SalesContact {
  /** Digits only, international format without "+" (wa.me format), or null. */
  whatsapp: string | null;
  email: string | null;
}

/** Where the marketing site's "Quero este modelo"/contact CTAs point. */
export function getSalesContact(): SalesContact {
  const whatsapp = (process.env.SALES_WHATSAPP || "").replace(/\D/g, "");
  const email = (process.env.SALES_EMAIL || "").trim();
  return { whatsapp: whatsapp || null, email: email || null };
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
  if (utmSource === "invite") return "Olá! Vi um convite feito com o Vitana.rsvp e gostaria de um para o nosso casamento.";
  return "Olá! Gostaria de saber mais sobre o Vitana.rsvp para o nosso casamento.";
}
