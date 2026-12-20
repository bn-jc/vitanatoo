import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { isMarketingInstance } from "@/lib/instance-mode";

/** Signs sessions in dev and tests only. Never in production: it ships in
 * the published image, so anyone could sign a session with it. */
const DEV_FALLBACK_SECRET = "default-vitanatoo-secret-for-build-purposes-only";
/** `.env.example`'s placeholder, as public as the fallback above. */
const EXAMPLE_SECRET = "generate-a-secure-random-secret-key-here";

/**
 * The key sessions are signed with. Read when it's used rather than at
 * import, so `next build` (which runs with NODE_ENV=production and no
 * secrets) still works. A couple's instance in production with no real
 * `JWT_SECRET` throws instead of falling back: no session can be signed or
 * read until it's set (start.sh refuses to start one too).
 */
export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim();
  if (process.env.NODE_ENV === "production" && !isMarketingInstance()) {
    if (!secret || secret === EXAMPLE_SECRET || secret === DEV_FALLBACK_SECRET) {
      throw new Error("JWT_SECRET is not set to a random secret. Set one (e.g. `openssl rand -hex 32`) and restart.");
    }
  }
  return new TextEncoder().encode(secret || DEV_FALLBACK_SECRET);
}

export interface SessionUser {
  id: string;
  phone: string;
  name: string | null;
}

export interface SessionPayload extends JWTPayload {
  user: SessionUser;
  expires: Date | string;
  /** The User.sessionVersion this was signed under (absent on cookies from
   * before it existed, which count as 0). See src/lib/session.ts. */
  sv?: number;
  /** Set when an admin is acting as this customer, to help them
   * ("Entrar como cliente", src/lib/admin-acting.ts): who, the
   * sessionVersion they were logged in under, and since when (ms). */
  admin?: { id: string; phone: string; name: string | null; sv: number; since: number };
}

export async function encrypt(payload: SessionPayload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getJwtSecret());
}

export async function decrypt(input: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(input, getJwtSecret(), {
    algorithms: ["HS256"],
  });
  return payload as SessionPayload;
}

/** Sets the session cookie for `user`, signed under their current
 * `sessionVersion` (so bumping it later ends this session). */
export async function login(
  user: { id: string; phone: string; name: string | null; sessionVersion: number },
  admin?: SessionPayload["admin"],
) {
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const session = await encrypt({ user: { id: user.id, phone: user.phone, name: user.name }, expires, sv: user.sessionVersion, ...(admin ? { admin } : {}) });

  try {
    const cookieStore = await cookies();
    cookieStore.set("session", session, {
      expires,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
  } catch {
    // Gracefully handle calling outside Next.js request context
  }
}

export async function logout() {
  try {
    const cookieStore = await cookies();
    cookieStore.set("session", "", { expires: new Date(0) });
  } catch {
    // Gracefully handle calling outside Next.js request context
  }
}

/**
 * The session cookie, if it's validly signed and not expired. It does NOT
 * check that the session hasn't been ended since (by a password change or
 * reset): routes and pages use getSession() from src/lib/session.ts, which
 * does. Kept apart so this file needs no database, for src/proxy.ts (which
 * also runs on the marketing site, which has none).
 */
export async function readSessionCookie(): Promise<SessionPayload | null> {
  if (process.env.VITANA_TEST_SESSION) {
    try {
      return JSON.parse(process.env.VITANA_TEST_SESSION) as SessionPayload;
    } catch {
      return null;
    }
  }
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get("session")?.value;
    if (!session) return null;
    return await decrypt(session);
  } catch {
    return null;
  }
}

export async function updateSession(request: NextRequest) {
  const session = request.cookies.get("session")?.value;
  if (!session) return;

  let parsed: SessionPayload;
  try {
    parsed = await decrypt(session);
  } catch {
    // Invalid/stale/corrupted cookie (e.g. signed under a rotated
    // JWT_SECRET) — treat as no session rather than crashing the request.
    return;
  }
  parsed.expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const res = NextResponse.next();
  res.cookies.set({
    name: "session",
    value: await encrypt(parsed),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: parsed.expires,
  });
  return res;
}
