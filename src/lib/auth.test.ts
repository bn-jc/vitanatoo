import { describe, it, expect } from "vitest";
import { SignJWT } from "jose";
import { encrypt, decrypt } from "./auth";

// Scope: only encrypt/decrypt (pure jose JWT round-trip, no next/headers
// involved). login()/logout()/getSession()/updateSession() touch cookies and
// the VITANA_TEST_SESSION bypass — covered later alongside API route tests.

describe("encrypt/decrypt round-trip", () => {
  it("decrypts back the same payload fields that were encrypted", async () => {
    const payload = { user: { id: "u1", phone: "841234567", name: "Ana", role: "USER" } };
    const token = await encrypt(payload);
    const decrypted = await decrypt(token);
    expect(decrypted.user).toEqual(payload.user);
  });

  it("produces a standard three-part JWT string", async () => {
    const token = await encrypt({ user: { id: "u1" } });
    expect(token.split(".")).toHaveLength(3);
  });

  it("rejects a malformed/tampered token", async () => {
    const token = await encrypt({ user: { id: "u1" } });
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
