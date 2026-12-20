/**
 * Who may use the shared app's admin (/admin and /api/admin/*):
 *
 * - **Admin accounts** (`ADMIN_PHONES`, comma-separated, e.g. "849902174"):
 *   an account logged in normally (phone + WhatsApp code) whose number is
 *   listed. A customer can't change their number, numbers are unique, and an
 *   account needs a code sent to its number, so only that phone's owner gets
 *   in. This is the only way into /admin.
 * - **Scripts**: `Authorization: Bearer $ADMIN_SECRET` on /api/admin/*, for
 *   creating customers from the command line. No ADMIN_SECRET, no way in by it.
 *
 * There's no admin role on users: a customer's login never reaches the admin.
 */
import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { isPlatformInstance } from "@/lib/instance-mode";
import { validateMozambicanPhone } from "@/lib/phone";
import { getSession } from "@/lib/session";

function adminSecret(): string | null {
  return process.env.ADMIN_SECRET?.trim() || null;
}

/** The admin numbers from ADMIN_PHONES, as stored (9 digits). */
export function adminPhones(): string[] {
  return (process.env.ADMIN_PHONES ?? "")
    .split(",")
    .map((p) => validateMozambicanPhone(p.trim()))
    .flatMap((check) => (check.valid ? [check.cleanPhone] : []));
}

/** Whether the logged-in account is an admin, by its number. */
export async function isAdminAccount(): Promise<boolean> {
  const admins = adminPhones();
  if (admins.length === 0) return false;
  const session = await getSession();
  return !!session && admins.includes(session.user.phone);
}

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Whether `given` is the admin secret, compared in constant time. */
export function isAdminSecret(given: string): boolean {
  const secret = adminSecret();
  return !!secret && timingSafeEqual(digest(given), digest(secret));
}

/**
 * The guard on every /api/admin route: a 404 off the shared app, a 401
 * unless it's an admin account (ADMIN_PHONES) or the secret as a bearer;
 * null when the request may go on.
 */
export async function requireAdmin(req: Request): Promise<NextResponse | null> {
  if (!isPlatformInstance()) return NextResponse.json({ error: "Não encontrado." }, { status: 404 });
  if (await isAdminAccount()) return null;
  const bearer = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (bearer && isAdminSecret(bearer)) return null;
  return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
}
