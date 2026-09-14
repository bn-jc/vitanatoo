import { NextRequest } from "next/server";
import { updateSession } from "@/lib/auth";

/**
 * Next.js Middleware — runs on every matched request before the route handler.
 *
 * Responsibilities:
 *   1. Roll the session cookie on every authenticated request so the 30-day
 *      expiry resets on activity (prevents unexpected logouts).
 *
 * Note: Auth enforcement (redirecting unauthenticated users) is intentionally
 * left to individual route handlers and page-level guards. Middleware only
 * handles the rolling update, and is a no-op when there's no session cookie
 * (see updateSession's early return) — so it's harmless to run on public,
 * unauthenticated pages like guest invite links too.
 */
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     *   - _next/static  (static assets)
     *   - _next/image   (image optimisation)
     *   - favicon.ico   (favicon)
     *   - /api/auth/*   (login/OTP routes — no session yet)
     */
    "/((?!_next/static|_next/image|favicon.ico|api/auth/).*)",
  ],
};
