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
