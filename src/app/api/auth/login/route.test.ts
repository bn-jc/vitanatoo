import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { makeRequest, uniqueIp } from "@/test/apiTestUtils";
import { makeUser } from "@/test/fixtures";
import bcrypt from "bcryptjs";
import { POST } from "./route";

beforeEach(() => resetPrismaMock());

const validBody = { phone: "841234567", password: "correct-password" };

describe("POST /api/auth/login", () => {
  it("returns 400 when phone is missing", async () => {
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: { password: "x" }, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when password is missing", async () => {
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: { phone: "841234567" }, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid Mozambican phone", async () => {
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: { phone: "123", password: "x" }, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(400);
  });

  it("returns 404 with notFound:true when the phone isn't registered", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toMatchObject({ notFound: true });
  });

  it("returns 400 when the account has no password set (legacy passwordless user)", async () => {
    prismaMock.user.findUnique.mockResolvedValue(makeUser({ password: null }));
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("senha de acesso");
  });

  it("returns 400 for an incorrect password", async () => {
    const hashed = await bcrypt.hash("the-real-password", 10);
    const user = makeUser({ password: hashed });
    prismaMock.user.findUnique.mockResolvedValue(user);
    prismaMock.user.update.mockResolvedValue({ ...user, failedLoginAttempts: 1 });
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("Palavra-passe incorreta.");
    // Counted against the account, whatever the IP.
    expect(prismaMock.user.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: user.id }, data: { failedLoginAttempts: { increment: 1 } },
    }));
  });

  it("locks login on the 10th wrong password in a row", async () => {
    const user = makeUser({ password: await bcrypt.hash("the-real-password", 4), failedLoginAttempts: 9 });
    prismaMock.user.findUnique.mockResolvedValue(user);
    prismaMock.user.update.mockResolvedValue({ ...user, failedLoginAttempts: 10 });
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(423);
    expect((await res.json()).lockedMinutes).toBe(15);
    expect(prismaMock.user.update).toHaveBeenLastCalledWith({
      where: { id: user.id }, data: { failedLoginAttempts: 0, loginLockedUntil: expect.any(Date) },
    });
  });

  it("refuses even the right password while locked, from any IP, without checking it", async () => {
    const compare = vi.spyOn(bcrypt, "compare");
    const user = makeUser({ password: await bcrypt.hash(validBody.password, 4), loginLockedUntil: new Date(Date.now() + 5 * 60 * 1000) });
    prismaMock.user.findUnique.mockResolvedValue(user);
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(423);
    const json = await res.json();
    expect(json.lockedMinutes).toBe(5);
    expect(json.error).toContain("Esqueceu-se?");
    expect(compare).not.toHaveBeenCalled();
    expect(prismaMock.user.update).not.toHaveBeenCalled();
    compare.mockRestore();
  });

  it("lets the owner in once the lock has run out, and clears the count", async () => {
    const user = makeUser({
      password: await bcrypt.hash(validBody.password, 4),
      failedLoginAttempts: 3,
      loginLockedUntil: new Date(Date.now() - 1000),
    });
    prismaMock.user.findUnique.mockResolvedValue(user);
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(200);
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: user.id }, data: { failedLoginAttempts: 0, loginLockedUntil: null },
    });
  });

  it("returns 200 with the user on correct credentials", async () => {
    const hashed = await bcrypt.hash(validBody.password, 10);
    const user = makeUser({ password: hashed, phone: validBody.phone });
    prismaMock.user.findUnique.mockResolvedValue(user);
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.user).toEqual({ id: user.id, phone: user.phone, name: user.name });
    // Nothing to clear on a clean login: no write.
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("returns 429 after exceeding the rate limit (5 requests/minute per ip)", async () => {
    const ip = uniqueIp();
    prismaMock.user.findUnique.mockResolvedValue(null);
    for (let i = 0; i < 5; i++) {
      await POST(makeRequest("http://localhost/api/auth/login", {
        method: "POST", body: validBody, headers: { "x-forwarded-for": ip },
      }));
    }
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": ip },
    }));
    expect(res.status).toBe(429);
  });

  it("returns 500 and does not throw if an unexpected error occurs", async () => {
    prismaMock.user.findUnique.mockRejectedValue(new Error("db down"));
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(500);
  });
});
