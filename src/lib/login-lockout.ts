import { prisma } from "@/lib/db";

/** Wrong passwords in a row before login is locked. */
export const LOGIN_MAX_FAILURES = 10;
/** How long it stays locked. A password reset (by email code) still works
 * meanwhile, and clears the lock, so the owner is never shut out by someone
 * else guessing. */
export const LOGIN_LOCKOUT_MS = 15 * 60 * 1000;

/** Minutes left on the account's login lock, or 0 when it isn't locked. */
export function loginLockMinutesLeft(user: { loginLockedUntil: Date | null }, now = Date.now()): number {
  if (!user.loginLockedUntil) return 0;
  const left = new Date(user.loginLockedUntil).getTime() - now;
  return left > 0 ? Math.ceil(left / 60000) : 0;
}

/**
 * Counts a wrong password against the account, locking login once there have
 * been LOGIN_MAX_FAILURES in a row. Resolves to the minutes it's now locked
 * for, or 0. The increment is atomic, so guesses sent in parallel all count.
 */
export async function recordFailedLogin(userId: string): Promise<number> {
  const { failedLoginAttempts } = await prisma.user.update({
    where: { id: userId },
    data: { failedLoginAttempts: { increment: 1 } },
    select: { failedLoginAttempts: true },
  });
  if (failedLoginAttempts < LOGIN_MAX_FAILURES) return 0;
  // Start the count over for when the lock ends.
  await prisma.user.update({
    where: { id: userId },
    data: { failedLoginAttempts: 0, loginLockedUntil: new Date(Date.now() + LOGIN_LOCKOUT_MS) },
  });
  return Math.ceil(LOGIN_LOCKOUT_MS / 60000);
}

/** The fields to write to clear the count and any lock (after a successful login or reset). */
export const CLEARED_LOGIN_LOCK = { failedLoginAttempts: 0, loginLockedUntil: null } as const;
