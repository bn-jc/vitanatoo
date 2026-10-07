import { prisma } from "@/lib/db";
import { readSessionCookie, type SessionPayload } from "@/lib/auth";
import { logError } from "@/lib/logger";

/**
 * Whether a signed session is still current: its account still exists and
 * it was signed under the account's current `sessionVersion`. Changing or
 * resetting the password bumps the version, which ends every session from
 * before (a stolen cookie included). Cookies from before versions existed
 * count as version 0, so they keep working until the first bump.
 */
export async function isSessionCurrent(session: SessionPayload): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { sessionVersion: true },
  });
  return !!user && user.sessionVersion === (session.sv ?? 0);
}

/**
 * The logged-in owner's session, or null. Every API route and server page
 * that needs to know who's logged in calls this (never auth.ts's
 * readSessionCookie(), which only checks the signature).
 */
export async function getSession(): Promise<SessionPayload | null> {
  const session = await readSessionCookie();
  if (!session) return null;
  // Route tests fake a session through this env var (src/test/apiTestUtils.ts)
  // with no user row behind it.
  if (process.env.VITANA_TEST_SESSION) return session;
  try {
    return (await isSessionCurrent(session)) ? session : null;
  } catch (error) {
    logError("Session check", error);
    return null;
  }
}
