import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/email", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./email")>();
  return { ...actual, sendEmail: vi.fn() };
});

import { sendOtp, EMAIL_TEMPLATES, OTP_RESEND_COOLDOWN_S, OTP_EXPIRY_MS } from "./otp";
import { sendEmail } from "./email";
import { verifyOtpCode } from "./sms";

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

  it("emails a 6-digit code from a secure random source, stores only its hash, and upserts the record", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(null);
    sendEmailMock.mockResolvedValue(true);

    await sendOtp("841234567", TEST_EMAIL);

    // Math.random is guessable from its earlier outputs; the code mustn't come from it.
    expect(Math.random).not.toHaveBeenCalled();
    const { to, subject, body } = sendEmailMock.mock.calls[0][0];
    expect({ to, subject }).toEqual({ to: TEST_EMAIL, subject: EMAIL_TEMPLATES.otpSubject });
    const code = body.match(/<strong[^>]*>(\d+)<\/strong>/)?.[1] ?? "";
    expect(code).toMatch(/^[1-9]\d{5}$/);
    expect(body).toBe(EMAIL_TEMPLATES.otpBody(code));
    const upsertCall = prismaMock.otpVerification.upsert.mock.calls[0][0];
    expect(upsertCall.where).toEqual({ phone: "841234567" });
    expect(upsertCall.create.code).not.toBe(code); // stored as a bcrypt hash, not plaintext
    expect(await verifyOtpCode(code, upsertCall.create.code as string)).toBe(true);
    expect((upsertCall.create.expiresAt as Date).getTime()).toBe(new Date("2026-06-15T12:00:00Z").getTime() + OTP_EXPIRY_MS);
  });

  it("resets attempts and an expired lock on the update branch when re-sending to an existing (expired-cooldown) phone", async () => {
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

  it("won't send a new code while the old one is locked for too many wrong guesses", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue({
      phone: "841234567",
      code: "old-hash",
      createdAt: new Date("2026-06-15T11:00:00Z"),
      expiresAt: new Date(),
      attempts: 5,
      lockedUntil: new Date("2026-06-15T12:10:00Z"), // 10 minutes from now
    } as never);

    const result = await sendOtp("841234567", TEST_EMAIL);

    expect(result).toEqual({ success: false, error: expect.stringContaining("10 minuto(s)"), waitSeconds: 600 });
    expect(prismaMock.otpVerification.upsert).not.toHaveBeenCalled();
    expect(sendEmailMock).not.toHaveBeenCalled();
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
