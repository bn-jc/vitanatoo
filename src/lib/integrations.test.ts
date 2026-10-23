import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

vi.mock("@/lib/storage", () => ({
  s3: { send: vi.fn() },
  STORAGE_BUCKET: "test-bucket",
}));

const { sendMailMock, verifyMock, createTransportMock } = vi.hoisted(() => {
  const sendMailMock = vi.fn();
  const verifyMock = vi.fn();
  const createTransportMock = vi.fn(() => ({ sendMail: sendMailMock, verify: verifyMock }));
  return { sendMailMock, verifyMock, createTransportMock };
});
vi.mock("nodemailer", () => ({
  default: { createTransport: createTransportMock },
}));

import { s3 } from "@/lib/storage";
import { getIntegrationsStatus } from "./integrations";

const s3SendMock = vi.mocked(s3.send);

function stubWhatsAppEnv() {
  vi.stubEnv("META_WHATSAPP_PHONE_NUMBER_ID", "123456");
  vi.stubEnv("META_WHATSAPP_ACCESS_TOKEN", "secret");
}

function stubStorageEnv() {
  vi.stubEnv("S3_ENDPOINT", "https://s3.example.com");
  vi.stubEnv("S3_BUCKET_NAME", "test-bucket");
  vi.stubEnv("S3_ACCESS_KEY_ID", "key");
  vi.stubEnv("S3_SECRET_ACCESS_KEY", "secret");
}

function stubSmtpEnv() {
  vi.stubEnv("SMTP_HOST", "smtp.example.com");
  vi.stubEnv("SMTP_PORT", "587");
  vi.stubEnv("SMTP_USER", "owner@example.com");
  vi.stubEnv("SMTP_PASSWORD", "app-password");
}

function mockJsonResponse(body: unknown, ok = true, status = ok ? 200 : 500) {
  return { ok, status, json: async () => body } as Response;
}

beforeEach(() => {
  vi.unstubAllEnvs();
  s3SendMock.mockReset();
  sendMailMock.mockReset();
  verifyMock.mockReset();
  createTransportMock.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("getIntegrationsStatus", () => {
  it("reports not_configured for all three when no env vars are set", async () => {
    const result = await getIntegrationsStatus();
    expect(result).toEqual({
      whatsapp: { state: "not_configured" },
      storage: { state: "not_configured" },
      email: { state: "not_configured" },
    });
  });

  describe("whatsapp (Meta Cloud API)", () => {
    it("reports connected when Meta accepts the number and token", async () => {
      stubWhatsAppEnv();
      const fetchSpy = vi.fn().mockResolvedValue(mockJsonResponse({ id: "123456" }));
      vi.stubGlobal("fetch", fetchSpy);

      const result = await getIntegrationsStatus();

      expect(fetchSpy).toHaveBeenCalledWith(
        "https://graph.facebook.com/v22.0/123456?fields=display_phone_number,verified_name",
        expect.objectContaining({ headers: { Authorization: "Bearer secret" } })
      );
      expect(result.whatsapp).toEqual({ state: "connected" });
    });

    it("reports error with Meta's message when it refuses", async () => {
      stubWhatsAppEnv();
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockJsonResponse({ error: { message: "Invalid OAuth access token" } }, false, 401)));

      const result = await getIntegrationsStatus();
      expect(result.whatsapp).toEqual({ state: "error", detail: "Invalid OAuth access token" });
    });

    it("reports error on a non-ok HTTP response without a message", async () => {
      stubWhatsAppEnv();
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockJsonResponse({}, false, 500)));

      const result = await getIntegrationsStatus();
      expect(result.whatsapp).toEqual({ state: "error", detail: "HTTP 500" });
    });

    it("reports error when fetch throws", async () => {
      stubWhatsAppEnv();
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

      const result = await getIntegrationsStatus();
      expect(result.whatsapp).toEqual({ state: "error", detail: "network down" });
    });
  });

  describe("storage (S3/R2)", () => {
    it("reports connected when HeadBucket succeeds", async () => {
      stubStorageEnv();
      s3SendMock.mockResolvedValue({} as never);

      const result = await getIntegrationsStatus();
      expect(result.storage).toEqual({ state: "connected" });
    });

    it("reports error when HeadBucket throws", async () => {
      stubStorageEnv();
      s3SendMock.mockRejectedValue(new Error("access denied"));

      const result = await getIntegrationsStatus();
      expect(result.storage).toEqual({ state: "error", detail: "access denied" });
    });
  });

  describe("email (SMTP)", () => {
    it("reports connected when transporter.verify succeeds", async () => {
      stubSmtpEnv();
      verifyMock.mockResolvedValue(true);

      const result = await getIntegrationsStatus();
      expect(result.email).toEqual({ state: "connected" });
    });

    it("reports error when transporter.verify throws", async () => {
      stubSmtpEnv();
      verifyMock.mockRejectedValue(new Error("auth failed"));

      const result = await getIntegrationsStatus();
      expect(result.email).toEqual({ state: "error", detail: "auth failed" });
    });
  });
});
