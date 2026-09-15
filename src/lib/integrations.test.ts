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

function stubEvolutionEnv() {
  vi.stubEnv("EVOLUTION_API_URL", "https://evo.example.com");
  vi.stubEnv("EVOLUTION_API_KEY", "secret");
  vi.stubEnv("EVOLUTION_INSTANCE_NAME", "Vitana");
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

function mockEvolutionResponse(body: unknown, ok = true, status = ok ? 200 : 500) {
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

  describe("whatsapp (Evolution API)", () => {
    it("reports connected when the instance's connectionState is open", async () => {
      stubEvolutionEnv();
      const fetchSpy = vi.fn().mockResolvedValue(mockEvolutionResponse({ instance: { state: "open" } }));
      vi.stubGlobal("fetch", fetchSpy);

      const result = await getIntegrationsStatus();

      expect(fetchSpy).toHaveBeenCalledWith(
        "https://evo.example.com/instance/connectionState/Vitana",
        expect.objectContaining({ headers: { apikey: "secret" } })
      );
      expect(result.whatsapp).toEqual({ state: "connected" });
    });

    it("reports error with the reported state when the instance isn't open", async () => {
      stubEvolutionEnv();
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockEvolutionResponse({ instance: { state: "close" } })));

      const result = await getIntegrationsStatus();
      expect(result.whatsapp).toEqual({ state: "error", detail: "Estado: close" });
    });

    it("reports error on a non-ok HTTP response", async () => {
      stubEvolutionEnv();
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockEvolutionResponse({}, false, 401)));

      const result = await getIntegrationsStatus();
      expect(result.whatsapp).toEqual({ state: "error", detail: "HTTP 401" });
    });

    it("reports error when fetch throws", async () => {
      stubEvolutionEnv();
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
