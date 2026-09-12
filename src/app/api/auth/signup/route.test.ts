import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/otp", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/otp")>();
  return { ...actual, sendOtp: vi.fn() };
});

import { makeRequest, uniqueIp } from "@/test/apiTestUtils";
import { sendOtp } from "@/lib/otp";
import { POST } from "./route";

const sendOtpMock = vi.mocked(sendOtp);

beforeEach(() => {
  resetPrismaMock();
  sendOtpMock.mockReset();
});

const validBody = { phone: "841234567", name: "Ana", password: "password123" };

describe("POST /api/auth/signup", () => {
  it("returns 400 when phone is missing", async () => {
    const res = await POST(makeRequest("http://localhost/api/auth/signup", {
      method: "POST", body: { password: "password123" }, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when the password is shorter than 6 characters", async () => {
    const res = await POST(makeRequest("http://localhost/api/auth/signup", {
      method: "POST", body: { phone: "841234567", password: "123" }, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid phone", async () => {
    const res = await POST(makeRequest("http://localhost/api/auth/signup", {
      method: "POST", body: { phone: "123", password: "password123" }, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(400);
  });

  it("returns 400 when the phone is already registered", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "u1" } as never);
    const res = await POST(makeRequest("http://localhost/api/auth/signup", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("já está registado");
  });

  it("dispatches an OTP and returns pendingVerification:true on success", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    sendOtpMock.mockResolvedValue({ success: true });
    const res = await POST(makeRequest("http://localhost/api/auth/signup", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ pendingVerification: true });
    expect(sendOtpMock).toHaveBeenCalledWith("841234567");
  });

  it("returns 429 with the OTP cooldown error when sendOtp fails", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    sendOtpMock.mockResolvedValue({ success: false, error: "Aguarde 30 segundo(s)...", waitSeconds: 30 });
    const res = await POST(makeRequest("http://localhost/api/auth/signup", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(429);
    const json = await res.json();
    expect(json.waitSeconds).toBe(30);
  });

  it("returns 429 after exceeding the rate limit (3 requests/window per ip)", async () => {
    const ip = uniqueIp();
    prismaMock.user.findUnique.mockResolvedValue(null);
    sendOtpMock.mockResolvedValue({ success: true });
    for (let i = 0; i < 3; i++) {
      await POST(makeRequest("http://localhost/api/auth/signup", {
        method: "POST", body: validBody, headers: { "x-forwarded-for": ip },
      }));
    }
    const res = await POST(makeRequest("http://localhost/api/auth/signup", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": ip },
    }));
    expect(res.status).toBe(429);
  });

  it("returns 500 on an unexpected error", async () => {
    prismaMock.user.findUnique.mockRejectedValue(new Error("db down"));
    const res = await POST(makeRequest("http://localhost/api/auth/signup", {
      method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() },
    }));
    expect(res.status).toBe(500);
  });
});
