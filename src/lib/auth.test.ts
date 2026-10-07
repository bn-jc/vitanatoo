import { describe, it, expect, afterEach, vi } from "vitest";
import { SignJWT, jwtVerify } from "jose";
import { NextRequest } from "next/server";
import { encrypt, decrypt, updateSession, getJwtSecret, type SessionPayload } from "./auth";

// Scope: only encrypt/decrypt (pure jose JWT round-trip, no next/headers
// involved). login()/logout()/getSession() touch cookies and the
// VITANA_TEST_SESSION bypass — covered later alongside API route tests.
// updateSession() is middleware-facing (takes a NextRequest directly, no
// next/headers) so it's testable here too.

/** These tests exercise generic JWT round-tripping, not the app's session
 * shape specifically, so fixtures intentionally omit fields (e.g. expires)
 * that a real session always has - cast rather than pad every payload. */
function fakePayload(p: Record<string, unknown>): SessionPayload {
  return p as unknown as SessionPayload;
}

describe("encrypt/decrypt round-trip", () => {
  it("decrypts back the same payload fields that were encrypted", async () => {
    const payload = fakePayload({ user: { id: "u1", phone: "841234567", name: "Ana", role: "USER" } });
    const token = await encrypt(payload);
    const decrypted = await decrypt(token);
    expect(decrypted.user).toEqual(payload.user);
  });

  it("produces a standard three-part JWT string", async () => {
    const token = await encrypt(fakePayload({ user: { id: "u1" } }));
    expect(token.split(".")).toHaveLength(3);
  });

  it("rejects a malformed/tampered token", async () => {
    const token = await encrypt(fakePayload({ user: { id: "u1" } }));
    const tampered = token.slice(0, -2) + "xx";
    await expect(decrypt(tampered)).rejects.toThrow();
  });

  it("rejects a token that isn't a JWT at all", async () => {
    await expect(decrypt("not-a-jwt")).rejects.toThrow();
  });

  it("rejects a token signed with a different secret", async () => {
    const otherSecret = new TextEncoder().encode("a-completely-different-secret");
    const foreignToken = await new SignJWT({ user: { id: "attacker" } })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("30d")
      .sign(otherSecret);
    await expect(decrypt(foreignToken)).rejects.toThrow();
  });
});

describe("updateSession", () => {
  it("rolls the session cookie forward for a valid session", async () => {
    const token = await encrypt(fakePayload({ user: { id: "u1" } }));
    const req = new NextRequest("http://localhost/dashboard", {
      headers: { cookie: `session=${token}` },
    });
    const res = await updateSession(req);
    expect(res).toBeDefined();
    expect(res!.cookies.get("session")?.value).toBeTruthy();
  });

  it("does nothing (no throw) when there's no session cookie", async () => {
    const req = new NextRequest("http://localhost/dashboard");
    await expect(updateSession(req)).resolves.toBeUndefined();
  });

  it("does not throw for an invalid/stale session cookie (e.g. signed under a rotated JWT_SECRET)", async () => {
    const req = new NextRequest("http://localhost/demo", {
      headers: { cookie: "session=not-a-valid-jwt" },
    });
    await expect(updateSession(req)).resolves.toBeUndefined();
  });
});

describe("getJwtSecret", () => {
  afterEach(() => vi.unstubAllEnvs());

  // The fallback and .env.example's placeholder ship in the image: a couple's
  // live instance must never sign sessions anyone could forge.
  it.each([
    ["unset", ""],
    ["blank", "   "],
    [".env.example's placeholder", "generate-a-secure-random-secret-key-here"],
    ["the dev fallback", "default-vitanatoo-secret-for-build-purposes-only"],
  ])("refuses a couple's production instance with JWT_SECRET %s", async (_label, value) => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("INSTANCE_MODE", "couple");
    vi.stubEnv("JWT_SECRET", value);
    expect(() => getJwtSecret()).toThrow(/JWT_SECRET/);
    await expect(encrypt(fakePayload({ user: { id: "u1" } }))).rejects.toThrow(/JWT_SECRET/);
  });

  it("uses a real secret in production, and signs with it", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("JWT_SECRET", "a-real-random-secret");
    const token = await encrypt(fakePayload({ user: { id: "u1" } }));
    const { payload } = await jwtVerify(token, new TextEncoder().encode("a-real-random-secret"));
    expect(payload.user).toEqual({ id: "u1" });
  });

  it("doesn't need one on the marketing site (no logins there) or in dev", () => {
    vi.stubEnv("JWT_SECRET", "");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("INSTANCE_MODE", "marketing");
    expect(() => getJwtSecret()).not.toThrow();
    vi.stubEnv("INSTANCE_MODE", "couple");
    vi.stubEnv("NODE_ENV", "development");
    expect(() => getJwtSecret()).not.toThrow();
  });
});
