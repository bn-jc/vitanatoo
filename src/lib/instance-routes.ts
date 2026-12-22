import { DEMO_ART, DEMO_INVITATIONS, DEMO_SLUG_REDIRECTS } from "@/lib/demo-invitations";

/**
 * Which paths exist in each instance mode — enforced by src/proxy.ts. See
 * src/lib/instance-mode.ts for what the modes are.
 */

function normalize(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

const MARKETING_EXACT_PATHS = new Set([
  "/", "/demos", "/templates", "/terms",
  "/robots.txt", "/sitemap.xml", "/opengraph-image", "/favicon.ico",
  "/api/health",
]);

const MARKETING_PREFIXES = ["/_next/", "/ingest/", `${DEMO_ART}/`];

/** Whether `pathname` exists on the marketing instance (vitana.rsvp). */
export function isMarketingPath(pathname: string): boolean {
  const path = normalize(pathname);
  if (MARKETING_EXACT_PATHS.has(path)) return true;
  if (MARKETING_PREFIXES.some((prefix) => path.startsWith(prefix))) return true;
  // Each demo's share image: /og/{demoSlug} (src/app/og/[slug]/route.tsx).
  const og = path.match(/^\/og\/([^/]+)$/);
  if (og) return Object.hasOwn(DEMO_INVITATIONS, og[1]) || Object.hasOwn(DEMO_SLUG_REDIRECTS, og[1]);
  // The public demo invitations live at /{demoSlug} (e.g. /demo-mpingo);
  // their old slugs (e.g. /demo-onyx) must get through too, to redirect.
  const segments = path.split("/").filter(Boolean);
  return segments.length === 1
    && (Object.hasOwn(DEMO_INVITATIONS, segments[0]) || Object.hasOwn(DEMO_SLUG_REDIRECTS, segments[0]));
}

const COUPLE_BLOCKED_PATHS = new Set(["/terms"]);

/** Brand-site-only pages that don't exist on a couple's instance. */
export function isCoupleBlockedPath(pathname: string): boolean {
  return COUPLE_BLOCKED_PATHS.has(normalize(pathname));
}
