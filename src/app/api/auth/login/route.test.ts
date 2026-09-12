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
    prismaMock.user.findUnique.mockResolvedValue(makeUser({ password: hashed }));
    const res = await POST(makeRequest("http://localhost/api/auth/login", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("Palavra-passe incorreta.");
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
    expect(json.user).toEqual({ id: user.id, phone: user.phone, name: user.name, role: user.role });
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
