import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { POST } from "./route";
import { verifyOtpCode } from "@/lib/sms";

const call = (secret: string | null = "s3cret") =>
  POST(new Request("http://localhost/api/admin/customers/u1/login-code", { method: "POST", headers: secret ? { authorization: `Bearer ${secret}` } : {} }), { params: Promise.resolve({ id: "u1" }) });

beforeEach(() => {
  resetPrismaMock();
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ADMIN_SECRET", "s3cret");
  prismaMock.user.findUnique.mockResolvedValue({ id: "u1", phone: "841234567", handle: "ayla" } as never);
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/admin/customers/[id]/login-code", () => {
  it("gives the admin a fresh code for the customer's phone, stored only as a hash", async () => {
    // A code from a moment ago: the admin doesn't wait the 60 seconds.
    prismaMock.otpVerification.findUnique.mockResolvedValue({ phone: "841234567", createdAt: new Date(), lockedUntil: null } as never);
    const res = await call();
    expect(res.status).toBe(200);
    const { code, phone, expiresInMinutes } = await res.json();
    expect(code).toMatch(/^\d{6}$/);
    expect(phone).toBe("841234567");
    expect(expiresInMinutes).toBe(5);
    const stored = prismaMock.otpVerification.upsert.mock.calls[0][0].update.code as string;
    expect(stored).not.toBe(code);
    expect(await verifyOtpCode(code, stored)).toBe(true);
  });

  it("isn't for anyone without the admin secret or session", async () => {
    expect((await call(null)).status).toBe(401);
    expect((await call("wrong")).status).toBe(401);
    expect(prismaMock.otpVerification.upsert).not.toHaveBeenCalled();
  });

  it("still respects a lock after too many wrong codes", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue({ phone: "841234567", createdAt: new Date(), lockedUntil: new Date(Date.now() + 60_000) } as never);
    expect((await call()).status).toBe(423);
  });

  it("says when the customer doesn't exist", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    expect((await call()).status).toBe(404);
  });
});
