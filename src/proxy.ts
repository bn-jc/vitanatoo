import { NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/auth";
import { getInstanceMode } from "@/lib/instance-mode";
import { isCoupleBlockedPath, isMarketingPath } from "@/lib/instance-routes";

/**
 * Next.js Proxy (formerly Middleware) — runs on every matched request before
 * the route handler, on the Node.js runtime (so INSTANCE_MODE is read at
 * request time, not baked in at build).
 *
 * Responsibilities:
 *   1. Instance-mode gating (see src/lib/instance-mode.ts):
 *      - "marketing" (vitana.rsvp): only the public brand pages exist —
 *        see isMarketingPath() in src/lib/instance-routes.ts. Everything else (login, dashboard,
 *        onboarding, real invitations, API) 404s, so the brand site can
 *        never act as a working owner login with no database behind it.
 *      - "couple": /terms (the brand site's terms) 404s.
 *   2. Roll the session cookie on every authenticated request so the 30-day
 *      expiry resets on activity (prevents unexpected logouts).
 *
 * Note: Auth enforcement (redirecting unauthenticated users) is intentionally
 * left to individual route handlers and page-level guards. The rolling update
 * is a no-op when there's no session cookie (see updateSession's early
 * return) — so it's harmless to run on public pages like guest invite links.
 */

function notFound(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  // Rewriting to a path no route claims renders the app's regular
  // not-found page (src/app/not-found.tsx) with a 404 status.
  return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (getInstanceMode() === "marketing") {
    // No auth at all on the brand site, so no session to roll.
    return isMarketingPath(pathname) ? undefined : notFound(request);
  }

  if (getInstanceMode() === "couple" && isCoupleBlockedPath(pathname)) return notFound(request);

  // Login/OTP routes set the session cookie themselves — don't race them.
  if (pathname.startsWith("/api/auth/")) return;
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all paths except Next's own static/image assets and the favicon.
     * (/api/auth/* IS matched — marketing mode must be able to 404 it — and
     * skipped for the session roll in proxy() above instead.)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
