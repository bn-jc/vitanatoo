/**
 * TEMPORARY: remove once Meta approves `vitana_codigo`. Admins then log in
 * like customers (phone + WhatsApp code), with their numbers listed in a
 * setting (ADMIN_PHONES), and this secret-based sign-in goes.
 *
 * Our own way into the shared app's admin (/admin and /api/admin/*): the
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

export const ADMIN_COOKIE = "admin_session";
export const ADMIN_SESSION_HOURS = 12;
const AUDIENCE = "vitana-admin";

function adminSecret(): string | null {
  return process.env.ADMIN_SECRET?.trim() || null;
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
 * The guard on every /api/admin route: a 404 off the shared app, a 500 with
 * no ADMIN_SECRET set, a 401 without the secret or an admin session; null
 * when the request may go on.
 */
export async function requireAdmin(req: Request): Promise<NextResponse | null> {
  if (!isPlatformInstance()) return NextResponse.json({ error: "Não encontrado." }, { status: 404 });
  if (!adminSecret()) return NextResponse.json({ error: "ADMIN_SECRET não está configurado." }, { status: 500 });
  const bearer = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (bearer && isAdminSecret(bearer)) return null;
  if (await isAdminSession(cookieValue(req, ADMIN_COOKIE))) return null;
  return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
}
