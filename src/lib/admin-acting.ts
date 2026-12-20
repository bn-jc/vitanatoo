/**
 * "Entrar como cliente": an admin (ADMIN_PHONES) opens a customer's own
 * dashboard to help them, with every page and ownership check working as for
 * the customer. The session is the customer's, plus `admin` saying who is
 * really there (src/lib/auth.ts); getSession() (src/lib/session.ts) ends it
 * once it's older than ACTING_HOURS, the admin's number leaves ADMIN_PHONES or
 * the admin's own sessions are ended. "Voltar à administração" logs the admin
 * back in as themselves.
 */
import type { SessionPayload } from "@/lib/auth";

export const ACTING_HOURS = 8;

/** Who is really logged in: the admin when acting as a customer, else the user. */
export function realAccount(session: SessionPayload): { id: string; phone: string } {
  return session.admin ?? session.user;
}

/** Whether an acting session has run past ACTING_HOURS. */
export function actingExpired(admin: NonNullable<SessionPayload["admin"]>, now = Date.now()): boolean {
  return now - admin.since > ACTING_HOURS * 60 * 60 * 1000;
}
