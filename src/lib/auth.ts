import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { isMarketingInstance } from "@/lib/instance-mode";

const jwtSecret = process.env.JWT_SECRET || "default-vitanatoo-secret-for-build-purposes-only";
const SECRET = new TextEncoder().encode(jwtSecret);

if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET && !isMarketingInstance()) {
  console.warn("WARNING: JWT_SECRET is not set. Using default fallback secret.");
}

export interface SessionUser {
  id: string;
  phone: string;
  name: string | null;
}

export interface SessionPayload extends JWTPayload {
  user: SessionUser;
  expires: Date | string;
}

export async function encrypt(payload: SessionPayload) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(SECRET);
}

export async function decrypt(input: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(input, SECRET, {
    algorithms: ["HS256"],
  });
  return payload as SessionPayload;
}

export async function login(user: { id: string; phone: string; name: string | null }) {
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const session = await encrypt({ user, expires });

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

export async function getSession(): Promise<SessionPayload | null> {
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
