/**
 * The Vitana brand site — the marketing instance on the apex domain. Used for
 * "made with Vitana" links and the email footer, which must point at the
 * brand site even when rendered by a couple's instance (whose own origin is
 * `getSiteUrl()`, e.g. https://ana-joao.vitana.rsvp).
 */
export const VITANA_URL = "https://vitana.rsvp";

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
