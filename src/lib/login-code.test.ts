import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsAppLoginCode: vi.fn() }));

import { checkCode, issueCode, sendCodeByWhatsApp } from "./login-code";
import { hashOtpCode } from "./sms";
import { sendWhatsAppLoginCode } from "./whatsapp";

const send = vi.mocked(sendWhatsAppLoginCode);
const row = (over: Record<string, unknown> = {}) => ({
  id: "o1", phone: "841234567", code: "", attempts: 0, lockedUntil: null,
  expiresAt: new Date(Date.now() + 60_000), createdAt: new Date(Date.now() - 120_000), ...over,
});

beforeEach(() => {
  resetPrismaMock();
  send.mockReset();
  prismaMock.otpVerification.delete.mockResolvedValue({} as never);
});

describe("issueCode", () => {
  it("makes a six-digit code and stores only its hash", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(null);
    const result = await issueCode("841234567");
    expect(result.ok && /^\d{6}$/.test(result.code)).toBe(true);
    const stored = prismaMock.otpVerification.upsert.mock.calls[0][0].create.code as string;
    expect(stored).not.toBe(result.ok ? result.code : "");
  });

  it("waits out the 60-second cooldown and a lock", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(row({ createdAt: new Date() }) as never);
    expect(await issueCode("841234567")).toMatchObject({ ok: false, status: 429 });
    prismaMock.otpVerification.findUnique.mockResolvedValue(row({ lockedUntil: new Date(Date.now() + 60_000) }) as never);
    expect(await issueCode("841234567")).toMatchObject({ ok: false, status: 423 });
  });
});

describe("sendCodeByWhatsApp", () => {
  it("sends the code it issued to the phone's WhatsApp", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(null);
    send.mockResolvedValue({ success: true });
    expect(await sendCodeByWhatsApp("841234567")).toEqual({ ok: true });
    expect(send).toHaveBeenCalledWith("841234567", expect.stringMatching(/^\d{6}$/));
  });

  it("drops a code that didn't go, so no cooldown blocks the retry", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(null);
    send.mockResolvedValue({ success: false });
    expect(await sendCodeByWhatsApp("841234567")).toMatchObject({ ok: false, status: 502 });
    expect(prismaMock.otpVerification.delete).toHaveBeenCalled();
  });
});

describe("checkCode", () => {
  it("accepts the right code once", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(row({ code: await hashOtpCode("123456") }) as never);
    expect(await checkCode("841234567", "123456")).toEqual({ ok: true });
    expect(prismaMock.otpVerification.delete).toHaveBeenCalled();
  });

  it("counts wrong codes and locks after five", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(row({ code: await hashOtpCode("123456"), attempts: 3 }) as never);
    expect(await checkCode("841234567", "000000")).toMatchObject({ ok: false, status: 400, error: expect.stringMatching(/Resta 1 tentativa\./) });
    prismaMock.otpVerification.findUnique.mockResolvedValue(row({ code: await hashOtpCode("123456"), attempts: 4 }) as never);
    expect(await checkCode("841234567", "000000")).toMatchObject({ ok: false, status: 423 });
    expect(prismaMock.otpVerification.update.mock.calls[1][0].data.lockedUntil).toBeInstanceOf(Date);
  });

  it("refuses an expired code, a locked phone and no code at all", async () => {
    prismaMock.otpVerification.findUnique.mockResolvedValue(row({ code: await hashOtpCode("123456"), expiresAt: new Date(Date.now() - 1) }) as never);
    expect(await checkCode("841234567", "123456")).toMatchObject({ ok: false, error: expect.stringMatching(/expirou/) });
    prismaMock.otpVerification.findUnique.mockResolvedValue(row({ code: await hashOtpCode("123456"), lockedUntil: new Date(Date.now() + 60_000) }) as never);
    expect(await checkCode("841234567", "123456")).toMatchObject({ ok: false, status: 423 });
    prismaMock.otpVerification.findUnique.mockResolvedValue(null);
    expect(await checkCode("841234567", "123456")).toMatchObject({ ok: false, status: 400 });
  });
});
