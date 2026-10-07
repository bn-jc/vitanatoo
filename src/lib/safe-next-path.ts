const BASE = "http://next.invalid";

/**
 * Where to go after logging in, from `?next=`. Only ever follows a
 * same-origin path (e.g. from a "Use this template" demo link) — guards
 * against `?next=` being used to redirect a freshly authenticated session
 * off-site. Resolved the way the browser will resolve it, so the tricks a
 * plain "starts with /" check misses (`//evil.com`, `/\evil.com`, a tab or
 * newline after the first slash) all fall back to the dashboard.
 */
export function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/")) return "/dashboard";
  let url: URL;
  try {
    url = new URL(raw, BASE);
  } catch {
    return "/dashboard";
  }
  if (url.origin !== BASE) return "/dashboard";
  return url.pathname + url.search + url.hash;
}
