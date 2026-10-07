import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { makeRequest, uniqueIp } from "@/test/apiTestUtils";
import { makeUser } from "@/test/fixtures";
import { hashOtpCode } from "@/lib/sms";
import { POST } from "./route";

beforeEach(() => {
  resetPrismaMock();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

const validBody = { phone: "841234567", code: "123456", newPassword: "newpassword123" };

async function otpRecord(overrides: Partial<{ code: string; expiresAt: Date; attempts: number; lockedUntil: Date | null }> = {}) {
  return {
    phone: "841234567",
    code: await hashOtpCode("123456"),
    expiresAt: new Date("2026-06-15T12:05:00Z"),
    attempts: 0,
    lockedUntil: null,
    createdAt: new Date("2026-06-15T12:00:00Z"),
    ...overrides,
  } as never;
}

describe("POST /api/auth/reset-password/verify", () => {
  it("returns 400 when phone or code is missing", async () => {
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { phone: "841234567" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when newPassword is too short", async () => {
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { ...validBody, newPassword: "123" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid phone", async () => {
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { ...validBody, phone: "1" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when there is no OTP entry", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(null);
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
  });

  it("returns 423 when locked", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(await otpRecord({ lockedUntil: new Date("2026-06-15T12:15:00Z") }));
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(423);
  });

  it("returns 400 and deletes the record when expired", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(await otpRecord({ expiresAt: new Date("2026-06-15T11:00:00Z") }));
    prismaMock.otpVerification.delete.mockResolvedValue({} as never);
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
    expect(prismaMock.otpVerification.delete).toHaveBeenCalled();
  });

  it("returns 400 with attemptsRemaining on a wrong code", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(await otpRecord());
    prismaMock.otpVerification.update.mockResolvedValue({} as never);
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { ...validBody, code: "000000" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.attemptsRemaining).toBe(4);
  });

  it("locks (423) once the max attempts is reached", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(await otpRecord({ attempts: 4 }));
    prismaMock.otpVerification.update.mockResolvedValue({} as never);
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { ...validBody, code: "000000" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(423);
  });

  it("updates the user's password and returns the session on a correct code", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(await otpRecord());
    prismaMock.otpVerification.delete.mockResolvedValue({} as never);
    const updatedUser = makeUser({ phone: "841234567" });
    prismaMock.user.update.mockResolvedValue(updatedUser);

    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.user).toEqual({ id: updatedUser.id, phone: updatedUser.phone, name: updatedUser.name });
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { phone: "841234567" },
      // Ends every earlier session, and clears any login lock.
      data: { password: expect.any(String), sessionVersion: { increment: 1 }, failedLoginAttempts: 0, loginLockedUntil: null },
    });
  });

  it("returns 500 on an unexpected error", async () => {
    prismaMock.otpVerification.findUnique.mockRejectedValue(new Error("db down"));
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(500);
  });
});
