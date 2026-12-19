/**
 * Who may use the shared app's admin (/admin and /api/admin/*):
 *
 * - **Admin phones** (`ADMIN_PHONES`, comma-separated, e.g. "849902174"): an
 *   account logged in normally (phone + code) whose number is listed. A
 *   customer can't change their number, numbers are unique, and an account
 *   needs a code sent to its number, so only that phone's owner gets in.
 * - **The ADMIN_SECRET** (TEMPORARY: remove once Meta approves
 *   `vitana_codigo`, when admins log in by WhatsApp code like everyone
 *   else). Our own way into the shared app's admin (/admin and /api/admin/*): the
 * `ADMIN_SECRET` itself, as `Authorization: Bearer …` for scripts, or once in
 * /admin's form, which leaves an admin session cookie for 12 hours. That
 * cookie is its own JWT (signed with JWT_SECRET, audience "vitana-admin", so
 * a customer's session can never pass for it) and carries a fingerprint of
 * the secret: changing ADMIN_SECRET signs every admin out. There's no admin
 * role on users: a customer's login never reaches the admin.
 */
import { createHash, timingSafeEqual } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { NextResponse } from "next/server";
import { getJwtSecret } from "@/lib/auth";
import { isPlatformInstance } from "@/lib/instance-mode";
import { validateMozambicanPhone } from "@/lib/phone";
import { getSession } from "@/lib/session";

export const ADMIN_COOKIE = "admin_session";
export const ADMIN_SESSION_HOURS = 12;
const AUDIENCE = "vitana-admin";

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

function fingerprint(secret: string): string {
  return digest(`vitana-admin:${secret}`).toString("hex").slice(0, 24);
}

/** A signed admin session for the cookie; null without an ADMIN_SECRET. */
export async function signAdminSession(): Promise<string | null> {
  const secret = adminSecret();
  if (!secret) return null;
  return new SignJWT({ fp: fingerprint(secret) })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_HOURS}h`)
    .sign(getJwtSecret());
}

/** Whether this admin session cookie is valid, unexpired and for the current ADMIN_SECRET. */
export async function isAdminSession(token: string | null | undefined): Promise<boolean> {
  const secret = adminSecret();
  if (!secret || !token) return false;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), { algorithms: ["HS256"], audience: AUDIENCE });
    return payload.fp === fingerprint(secret);
  } catch {
    return false;
  }
}

function cookieValue(req: Request, name: string): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

/**
 * The guard on every /api/admin route: a 404 off the shared app, a 401
 * unless it's an admin account (ADMIN_PHONES), the secret or an admin
 * session; null when the request may go on.
 */
export async function requireAdmin(req: Request): Promise<NextResponse | null> {
  if (!isPlatformInstance()) return NextResponse.json({ error: "Não encontrado." }, { status: 404 });
  if (await isAdminAccount()) return null;
  if (!adminSecret()) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  const bearer = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (bearer && isAdminSecret(bearer)) return null;
  if (await isAdminSession(cookieValue(req, ADMIN_COOKIE))) return null;
  return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
}
