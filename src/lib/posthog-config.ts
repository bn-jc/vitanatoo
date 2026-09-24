/**
 * Per-deployment PostHog settings, read at request/runtime (never inlined at
 * build time) so a single published image serves every couple's own PostHog
 * project. `POSTHOG_KEY`/`POSTHOG_HOST` are the current names; the old
 * `NEXT_PUBLIC_POSTHOG_*` names are still honoured so existing deployments
 * keep working unchanged.
 */
export const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";

export function getPostHogConfig(): { key: string | null; host: string } {
  const key = (process.env.POSTHOG_KEY || process.env.NEXT_PUBLIC_POSTHOG_KEY || "").trim();
  const host = (process.env.POSTHOG_HOST || process.env.NEXT_PUBLIC_POSTHOG_HOST || DEFAULT_POSTHOG_HOST)
    .trim()
    .replace(/\/+$/, "");
  return { key: key || null, host };
}

/** The static-assets host that pairs with an ingest host
 * (`us.i.posthog.com` → `us-assets.i.posthog.com`). Self-hosted PostHog
 * serves both from the same host, so non-Cloud hosts come back unchanged. */
export function getPostHogAssetsHost(host: string): string {
  return host.replace(".i.posthog.com", "-assets.i.posthog.com");
}
