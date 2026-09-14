import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/otp", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/otp")>();
  return { ...actual, sendOtp: vi.fn() };
});

import { makeRequest, uniqueIp } from "@/test/apiTestUtils";
import { makeUser } from "@/test/fixtures";
import { sendOtp } from "@/lib/otp";
import { POST } from "./route";

const sendOtpMock = vi.mocked(sendOtp);

beforeEach(() => {
  resetPrismaMock();
  sendOtpMock.mockReset();
});

describe("POST /api/auth/reset-password/send", () => {
  it("returns 400 when phone is missing", async () => {
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: {}, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid phone", async () => {
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { phone: "1" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
  });

  it("returns 404 when no account is associated with the phone", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { phone: "841234567" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(404);
  });

  it("returns 400 when the account has no email configured", async () => {
    prismaMock.user.findUnique.mockResolvedValue(makeUser());
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { phone: "841234567" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(400);
    expect(sendOtpMock).not.toHaveBeenCalled();
  });

  it("dispatches an OTP by email and returns success:true with a masked email", async () => {
    prismaMock.user.findUnique.mockResolvedValue(makeUser({ email: "ana@example.com" }));
    sendOtpMock.mockResolvedValue({ success: true });
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { phone: "841234567" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(200);
    expect(sendOtpMock).toHaveBeenCalledWith("841234567", "ana@example.com");
    await expect(res.json()).resolves.toEqual({ success: true, maskedEmail: "an***@example.com" });
  });

  it("returns 429 when sendOtp reports the resend cooldown", async () => {
    prismaMock.user.findUnique.mockResolvedValue(makeUser({ email: "ana@example.com" }));
    sendOtpMock.mockResolvedValue({ success: false, error: "Aguarde...", waitSeconds: 45 });
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { phone: "841234567" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(429);
  });

  it("returns 429 after exceeding the rate limit (3 requests/minute per ip)", async () => {
    const ip = uniqueIp();
    prismaMock.user.findUnique.mockResolvedValue(makeUser({ email: "ana@example.com" }));
    sendOtpMock.mockResolvedValue({ success: true });
    for (let i = 0; i < 3; i++) {
      await POST(makeRequest("http://localhost/x", { method: "POST", body: { phone: "841234567" }, headers: { "x-forwarded-for": ip } }));
    }
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { phone: "841234567" }, headers: { "x-forwarded-for": ip } }));
    expect(res.status).toBe(429);
  });

  it("returns 500 on an unexpected error", async () => {
    prismaMock.user.findUnique.mockRejectedValue(new Error("db down"));
    const res = await POST(makeRequest("http://localhost/x", { method: "POST", body: { phone: "841234567" }, headers: { "x-forwarded-for": uniqueIp() } }));
    expect(res.status).toBe(500);
  });
});
