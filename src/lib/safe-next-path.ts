const BASE = "http://next.invalid";

/**
 * Where to go after logging in, from `?next=`. Only ever follows a
 * same-origin path (e.g. from a "Use this template" demo link) — guards
 * against `?next=` being used to redirect a freshly authenticated session
 * off-site. Resolved the way the browser will resolve it, so the tricks a
 * plain "starts with /" check misses (`//evil.com`, `/\evil.com`, a tab or
 * newline after the first slash) all go to `fallback`, the dashboard unless told otherwise.
 */
export function safeNextPath(raw: string | null | undefined, fallback = "/dashboard"): string {
  if (!raw || !raw.startsWith("/")) return fallback;
  let url: URL;
  try {
    url = new URL(raw, BASE);
  } catch {
    return fallback;
  }
  if (url.origin !== BASE) return fallback;
  return url.pathname + url.search + url.hash;
}

/** `/login` or `/criar-conta`, going on to `next` afterwards when there is one. */
export function authPath(page: "/login" | "/criar-conta", next?: string | null): string {
  return next ? `${page}?next=${encodeURIComponent(next)}` : page;
}

/** Copies a demo into the visitor's account as a new draft, once they're logged in. */
export function fromDemoPath(demoSlug: string): string {
  return `/dashboard/new/from-demo/${demoSlug}`;
}
