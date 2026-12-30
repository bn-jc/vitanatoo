/**
 * The Vitana brand site — the marketing instance on the apex domain. Used for
 * "made with Vitana" links and the email footer, which must point at the
 * brand site even when rendered by a couple's instance (whose own origin is
 * `getSiteUrl()`, e.g. https://ana-joao.vitana.rsvp).
 */
export const VITANA_URL = "https://vitana.rsvp";

/** Vitana's own Instagram page, linked in the landing page's footer. */
export const VITANA_INSTAGRAM_URL = "https://www.instagram.com/vitana.rsvp/";

/**
 * Public origin of *this* instance (no trailing slash), from `APP_URL` —
 * `https://vitana.rsvp` for the marketing instance,
 * `https://<couple>.vitana.rsvp` for a couple's. Server-only: read at
 * request time, never inlined into a client bundle, so one image serves any
 * host. Falls back to localhost for local dev.
 */
export function getSiteUrl(): string {
  const url = process.env.APP_URL?.trim();
  return (url || "http://localhost:3000").replace(/\/+$/, "");
}

/** Where a "made with Vitana" link sits: a couple's real invitation, or a
 * public sample invitation (whose clicks shouldn't count as referrals). */
export type VitanaReferralSource = "invite" | "demo";

/**
 * A brand-site link tagged with standard UTM params, so the marketing
 * instance's PostHog attributes the visit (posthog-js reads `utm_*` off the
 * landing URL by itself) and the landing page can tailor its contact CTA.
 * `campaign` names the referring couple — their instance's hostname, e.g.
 * `ana-joao.vitana.rsvp`.
 */
export function buildVitanaReferralUrl(source: VitanaReferralSource, campaign?: string | null): string {
  const params = new URLSearchParams({ utm_source: source, utm_medium: "referral" });
  if (campaign) params.set("utm_campaign", campaign);
  return `${VITANA_URL}/?${params}`;
}
