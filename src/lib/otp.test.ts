import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/email", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./email")>();
  return { ...actual, sendEmail: vi.fn() };
});

import { sendOtp, EMAIL_TEMPLATES, OTP_RESEND_COOLDOWN_S, OTP_EXPIRY_MS } from "./otp";
import { sendEmail } from "./email";

const sendEmailMock = vi.mocked(sendEmail);
const TEST_EMAIL = "ana@example.com";

beforeEach(() => {
  resetPrismaMock();
  sendEmailMock.mockReset();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("EMAIL_TEMPLATES.otpBody", () => {
  it("includes the code and the 5-minute validity notice", () => {
    const msg = EMAIL_TEMPLATES.otpBody("654321");
    expect(msg).toContain("654321");
    expect(msg).toContain("5 minutos");
  });
});

describe("sendOtp", () => {
  it("rejects with a cooldown message if a code was requested less than 60s ago", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue({
      phone: "841234567",
      code: "hash",
      createdAt: new Date("2026-06-15T11:59:30Z"), // 30s ago
      expiresAt: new Date(),
      attempts: 0,
      lockedUntil: null,
    } as never);

    const result = await sendOtp("841234567", TEST_EMAIL);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("Aguarde");
      expect(result.waitSeconds).toBe(30);
    }
    expect(sendEmailMock).not.toHaveBeenCalled();
    expect(prismaMock.otpVerification.upsert).not.toHaveBeenCalled();
  });

  it(`allows a new code once the ${OTP_RESEND_COOLDOWN_S}s cooldown has elapsed`, async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue({
      phone: "841234567",
      code: "hash",
      createdAt: new Date("2026-06-15T11:58:00Z"), // 120s ago
      expiresAt: new Date(),
      attempts: 0,
      lockedUntil: null,
    } as never);
    sendEmailMock.mockResolvedValue(true);

    const result = await sendOtp("841234567", TEST_EMAIL);

    expect(result.success).toBe(true);
    expect(prismaMock.otpVerification.upsert).toHaveBeenCalled();
  });

  it("generates a deterministic 6-digit code (given a mocked Math.random), hashes it, and upserts the record", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(null);
    sendEmailMock.mockResolvedValue(true);

    await sendOtp("841234567", TEST_EMAIL);

    // Math.random mocked to 0.5 → Math.floor(100000 + 0.5 * 900000) = 550000
    expect(sendEmailMock).toHaveBeenCalledWith({
      to: TEST_EMAIL,
      subject: EMAIL_TEMPLATES.otpSubject,
      body: EMAIL_TEMPLATES.otpBody("550000"),
    });
    const upsertCall = prismaMock.otpVerification.upsert.mock.calls[0][0];
    expect(upsertCall.where).toEqual({ phone: "841234567" });
    expect(upsertCall.create.code).not.toBe("550000"); // stored as a bcrypt hash, not plaintext
    expect((upsertCall.create.expiresAt as Date).getTime()).toBe(new Date("2026-06-15T12:00:00Z").getTime() + OTP_EXPIRY_MS);
  });

  it("resets attempts/lockedUntil on the update branch when re-sending to an existing (expired-cooldown) phone", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue({
      phone: "841234567",
      code: "old-hash",
      createdAt: new Date("2026-06-15T11:00:00Z"),
      expiresAt: new Date(),
      attempts: 3,
      lockedUntil: new Date(),
    } as never);
    sendEmailMock.mockResolvedValue(true);

    await sendOtp("841234567", TEST_EMAIL);

    const upsertCall = prismaMock.otpVerification.upsert.mock.calls[0][0];
    expect(upsertCall.update.attempts).toBe(0);
    expect(upsertCall.update.lockedUntil).toBeNull();
  });

  it("deletes the just-created record and returns a failure message when the email send fails", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(null);
    sendEmailMock.mockResolvedValue(false);
    prismaMock.otpVerification.delete.mockResolvedValue({} as never);

    const result = await sendOtp("841234567", TEST_EMAIL);

    expect(result).toEqual({ success: false, error: "Falha ao enviar o e-mail de verificação. Por favor, tente novamente." });
    expect(prismaMock.otpVerification.delete).toHaveBeenCalledWith({ where: { phone: "841234567" } });
  });

  it("still returns failure even if the cleanup delete itself throws", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(null);
    sendEmailMock.mockResolvedValue(false);
    prismaMock.otpVerification.delete.mockRejectedValue(new Error("db error"));

    const result = await sendOtp("841234567", TEST_EMAIL);
    expect(result.success).toBe(false);
  });
});
