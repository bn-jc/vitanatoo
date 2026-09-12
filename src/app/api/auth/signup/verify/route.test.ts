import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/r2", () => ({
  r2: { send: vi.fn().mockResolvedValue({}) },
  R2_BUCKET: "test-bucket",
}));
vi.mock("@/lib/email", () => ({ notifyAdmins: vi.fn().mockResolvedValue(undefined) }));

import { makeRequest, uniqueIp } from "@/test/apiTestUtils";
import { makeUser } from "@/test/fixtures";
import { r2 } from "@/lib/r2";
import { notifyAdmins } from "@/lib/email";
import { hashOtpCode } from "@/lib/sms";
import { POST } from "./route";

const r2SendMock = vi.mocked(r2.send);
const notifyAdminsMock = vi.mocked(notifyAdmins);

beforeEach(() => {
  resetPrismaMock();
  r2SendMock.mockClear();
  notifyAdminsMock.mockClear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

const validBody = { phone: "841234567", name: "Ana", password: "password123", code: "123456" };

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

describe("POST /api/auth/signup/verify", () => {
  it("returns 400 when phone or code is missing", async () => {
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { phone: "841234567" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when the password is too short", async () => {
    const res = await POST(makeRequest("http://localhost/x", {
      method: "POST", body: { ...validBody, password: "123" }, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(400);
  });

  it("returns 400 if the phone got registered concurrently", async () => {
    prismaMock.user.findUnique.mockResolvedValue(makeUser());
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when there is no OTP entry", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.otpVerification.findUnique.mockResolvedValue(null);
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
  });

  it("returns 423 with lockedMinutes when the entry is locked", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.otpVerification.findUnique.mockResolvedValue(await otpRecord({ lockedUntil: new Date("2026-06-15T12:10:00Z") }));
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(423);
    const json = await res.json();
    expect(json.lockedMinutes).toBe(10);
  });

  it("returns 400 and deletes the record when the OTP has expired", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.otpVerification.findUnique.mockResolvedValue(await otpRecord({ expiresAt: new Date("2026-06-15T11:00:00Z") }));
    prismaMock.otpVerification.delete.mockResolvedValue({} as never);
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
    expect(prismaMock.otpVerification.delete).toHaveBeenCalledWith({ where: { phone: "841234567" } });
  });

  it("returns 400 with attemptsRemaining on a wrong code below the lockout threshold", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.otpVerification.findUnique.mockResolvedValue(await otpRecord({ attempts: 1 }));
    prismaMock.otpVerification.update.mockResolvedValue({} as never);
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { ...validBody, code: "000000" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.attemptsRemaining).toBe(3);
    expect(prismaMock.otpVerification.update).toHaveBeenCalledWith({
      where: { phone: "841234567" },
      data: { attempts: 2, lockedUntil: undefined },
    });
  });

  it("locks the entry (423) once the wrong code reaches the max attempts", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.otpVerification.findUnique.mockResolvedValue(await otpRecord({ attempts: 4 }));
    prismaMock.otpVerification.update.mockResolvedValue({} as never);
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { ...validBody, code: "000000" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(423);
    const updateCall = prismaMock.otpVerification.update.mock.calls[0][0];
    expect(updateCall.data.attempts).toBe(5);
    expect(updateCall.data.lockedUntil).toBeInstanceOf(Date);
  });

  it("creates the user, notifies admins, uploads an R2 folder, and returns the session on a correct code", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.otpVerification.findUnique.mockResolvedValue(await otpRecord());
    prismaMock.otpVerification.delete.mockResolvedValue({} as never);
    const createdUser = makeUser({ phone: "841234567", name: "Ana" });
    prismaMock.user.create.mockResolvedValue(createdUser);

    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.user).toEqual({ id: createdUser.id, phone: createdUser.phone, name: createdUser.name, role: createdUser.role });
    expect(r2SendMock).toHaveBeenCalled();
    expect(notifyAdminsMock).toHaveBeenCalled();
  });

  it("still succeeds even if the R2 folder-creation call fails", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.otpVerification.findUnique.mockResolvedValue(await otpRecord());
    prismaMock.otpVerification.delete.mockResolvedValue({} as never);
    prismaMock.user.create.mockResolvedValue(makeUser());
    r2SendMock.mockRejectedValueOnce(new Error("R2 down"));

    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(200);
  });

  it("returns 500 on an unexpected error", async () => {
    prismaMock.user.findUnique.mockRejectedValue(new Error("db down"));
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(500);
  });
});
