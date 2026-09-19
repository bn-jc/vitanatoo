import { PostHog } from "posthog-node";

let client: PostHog | null | undefined;

/**
 * Server-side PostHog client for capturing exceptions from API routes (e.g.
 * the /api/upload catch blocks) so they show up in PostHog alongside the
 * session that triggered them. Optional: no-ops when NEXT_PUBLIC_POSTHOG_KEY
 * isn't set, same bypass pattern as sendEmail()/sendWhatsApp().
 */
function getClient(): PostHog | null {
  if (client !== undefined) return client;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  client = key
    ? new PostHog(key, { host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.posthog.com" })
    : null;
  return client;
}

export function captureServerException(error: unknown, distinctId?: string, properties?: Record<string, unknown>) {
  getClient()?.captureException(error, distinctId, properties);
}

/**
 * Captures a server-side business event (e.g. a WhatsApp send outcome) that
 * isn't tied to a particular browser session. Events aren't attributed to a
 * real person — distinctId defaults to a fixed "vitana-server" id — since
 * these are system actions (crons, API routes), not something a guest or the
 * owner did in a session PostHog can otherwise link it to.
 */
export function captureServerEvent(event: string, properties?: Record<string, unknown>, distinctId = "vitana-server") {
  getClient()?.capture({ distinctId, event, properties });
}
