import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsApp: vi.fn() }));

import { makeRequest } from "@/test/apiTestUtils";
import { sendWhatsApp } from "@/lib/whatsapp";
import { POST } from "./route";

const sendWhatsAppMock = vi.mocked(sendWhatsApp);

function invitation(overrides: Record<string, unknown> = {}) {
  return {
    id: "inv1",
    brideName: "Ana",
    groomName: "Bruno",
    eventDate: new Date("2026-12-31T18:00:00Z"),
    countdownRecipientPhones: JSON.stringify(["841234567", "849876543"]),
    countdownReminderTemplate: null,
    countdownLastSentAt: null,
    ...overrides,
  };
}

function callRoute(headers: Record<string, string> = { authorization: "Bearer test-secret" }) {
  return POST(makeRequest("http://localhost/api/cron/countdown", { method: "POST", headers }));
}

beforeEach(() => {
  resetPrismaMock();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-01T09:00:00Z"));
  process.env.CRON_SECRET = "test-secret";
  sendWhatsAppMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1", apiStatus: "PENDING" });
});

afterEach(() => {
  vi.useRealTimers();
  delete process.env.CRON_SECRET;
});

describe("POST /api/cron/countdown", () => {
  it("returns 401 without the correct bearer secret", async () => {
    const res = await callRoute({ authorization: "Bearer wrong" });
    expect(res.status).toBe(401);
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
  });

  it("returns 500 when CRON_SECRET isn't configured", async () => {
    delete process.env.CRON_SECRET;
    const res = await callRoute();
    expect(res.status).toBe(500);
  });

  it("sends the countdown message to every recipient and marks the invitation notified today", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([invitation()] as never);

    const res = await callRoute();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ notified: 2, failed: 0 });

    expect(sendWhatsAppMock).toHaveBeenCalledTimes(2);
    expect(sendWhatsAppMock).toHaveBeenCalledWith({
      recipient: "841234567",
      message: expect.stringContaining("faltam apenas 30 dias"),
    });
    expect(prismaMock.invitation.update).toHaveBeenCalledWith({
      where: { id: "inv1" },
      data: { countdownLastSentAt: expect.any(Date) },
    });
  });

  it("sends the day-of message when the wedding is today", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitation({ eventDate: new Date("2026-12-01T18:00:00Z") }),
    ] as never);

    await callRoute();
    expect(sendWhatsAppMock).toHaveBeenCalledWith({
      recipient: "841234567",
      message: expect.stringContaining("é hoje o nosso grande dia"),
    });
  });

  it("skips an invitation already notified today", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitation({ countdownLastSentAt: new Date("2026-12-01T07:00:00Z") }),
    ] as never);

    const res = await callRoute();
    const json = await res.json();
    expect(json).toEqual({ notified: 0, failed: 0 });
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
    expect(prismaMock.invitation.update).not.toHaveBeenCalled();
  });

  it("skips an invitation with no recipient phones configured", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitation({ countdownRecipientPhones: JSON.stringify([]) }),
    ] as never);

    const res = await callRoute();
    const json = await res.json();
    expect(json).toEqual({ notified: 0, failed: 0 });
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
  });

  it("counts a failed WhatsApp send without throwing", async () => {
    sendWhatsAppMock.mockResolvedValue({ success: false });
    prismaMock.invitation.findMany.mockResolvedValue([invitation()] as never);

    const res = await callRoute();
    const json = await res.json();
    expect(json).toEqual({ notified: 0, failed: 2 });
    expect(prismaMock.invitation.update).toHaveBeenCalled();
  });
});
