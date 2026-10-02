import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { checkWhatsAppStatusMock } = vi.hoisted(() => ({
  checkWhatsAppStatusMock: vi.fn(),
}));
vi.mock("@/lib/integrations", () => ({ checkWhatsAppStatus: checkWhatsAppStatusMock }));

import { makeRequest } from "@/test/apiTestUtils";
import { GET } from "./route";

function callRoute(headers: Record<string, string> = { authorization: "Bearer test-secret" }) {
  return GET(makeRequest("http://localhost/api/health/whatsapp", { headers }));
}

beforeEach(() => {
  process.env.CRON_SECRET = "test-secret";
  checkWhatsAppStatusMock.mockReset();
});

afterEach(() => {
  delete process.env.CRON_SECRET;
});

describe("GET /api/health/whatsapp", () => {
  it("refuses to run when CRON_SECRET isn't set", async () => {
    delete process.env.CRON_SECRET;
    const res = await callRoute();
    expect(res.status).toBe(500);
    expect(checkWhatsAppStatusMock).not.toHaveBeenCalled();
  });

  it("returns 401 without the right bearer token", async () => {
    const res = await callRoute({ authorization: "Bearer wrong" });
    expect(res.status).toBe(401);
    expect(checkWhatsAppStatusMock).not.toHaveBeenCalled();
  });

  it("returns 200 while the Evolution instance is connected", async () => {
    checkWhatsAppStatusMock.mockResolvedValue({ state: "connected" });
    const res = await callRoute();
    expect(res.status).toBe(200);
    expect((await res.json()).whatsapp).toEqual({ state: "connected" });
  });

  it("returns 503 when the instance is disconnected", async () => {
    checkWhatsAppStatusMock.mockResolvedValue({ state: "error", detail: "Estado: close" });
    const res = await callRoute();
    expect(res.status).toBe(503);
    expect((await res.json()).whatsapp).toEqual({ state: "error", detail: "Estado: close" });
  });

  it("returns 503 when WhatsApp isn't configured", async () => {
    checkWhatsAppStatusMock.mockResolvedValue({ state: "not_configured" });
    const res = await callRoute();
    expect(res.status).toBe(503);
  });
});
