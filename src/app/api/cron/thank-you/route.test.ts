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
    slug: "sabado",
    brideName: "Maria",
    groomName: "João",
    eventDate: new Date("2026-06-14T15:00:00Z"), // 1 day before "today" below
    thankYouDaysAfter: 1,
    thankYouAudience: "CONFIRMED",
    thankYouTemplate: null,
    ...overrides,
  };
}

const ana = { id: "g1", name: "Ana", phone: "849876543", slug: "ana-silva", count: 1 };

function callRoute(headers: Record<string, string> = { authorization: "Bearer test-secret" }) {
  return POST(makeRequest("http://localhost/api/cron/thank-you", { method: "POST", headers }));
}

beforeEach(() => {
  resetPrismaMock();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T09:00:00Z"));
  process.env.CRON_SECRET = "test-secret";
  process.env.APP_URL = "https://vitana.rsvp";
  sendWhatsAppMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1", apiStatus: "PENDING" });
});

afterEach(() => {
  vi.useRealTimers();
  delete process.env.CRON_SECRET;
  delete process.env.APP_URL;
});

describe("POST /api/cron/thank-you", () => {
  it("returns 401 without the correct bearer secret", async () => {
    const res = await callRoute({ authorization: "Bearer wrong" });
    expect(res.status).toBe(401);
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
  });

  it("leaves out guests the owner already messaged after the wedding day", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([invitation()] as never);
    prismaMock.guest.findMany.mockResolvedValue([] as never);

    await callRoute();

    expect(prismaMock.guest.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        sentMessages: { none: { status: "SENT", createdAt: { gte: new Date("2026-06-15T00:00:00Z") } } },
      }),
    }));
  });

  it("returns 500 when CRON_SECRET isn't configured", async () => {
    delete process.env.CRON_SECRET;
    const res = await callRoute();
    expect(res.status).toBe(500);
  });

  it("sends the default thank-you on the scheduled day and marks the guest", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([invitation()] as never);
    prismaMock.guest.findMany.mockResolvedValue([ana] as never);

    const res = await callRoute();
    expect(await res.json()).toEqual({ notified: 1, failed: 0 });

    expect(prismaMock.guest.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ invitationId: "inv1", status: { in: ["CONFIRMED"] }, thankYouNotifiedAt: null }),
    }));
    expect(sendWhatsAppMock).toHaveBeenCalledWith({
      recipient: "849876543",
      message: expect.stringContaining("Obrigado por fazeres parte do nosso grande dia"),
      template: expect.objectContaining({ name: "vitana_agradecimento" }),
    });
    expect(sendWhatsAppMock.mock.calls[0][0].message).toContain("https://vitana.rsvp/sabado/ana-silva");
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ guestId: "g1", channel: "WHATSAPP", status: "SENT" }) })
    );
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { thankYouNotifiedAt: expect.any(Date) } });
  });

  it("uses the configured template and audience", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitation({ thankYouTemplate: "Obrigado {{nome}}! — {{casal}}", thankYouAudience: "RESPONDED" }),
    ] as never);
    prismaMock.guest.findMany.mockResolvedValue([ana] as never);

    await callRoute();

    expect(prismaMock.guest.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ status: { in: ["CONFIRMED", "DECLINED"] } }),
    }));
    expect(sendWhatsAppMock.mock.calls[0][0].message).toContain("Obrigado Ana! — João & Maria");
  });

  it("waits until the configured number of days after the wedding", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([invitation({ thankYouDaysAfter: 3 })] as never);

    const res = await callRoute();
    expect(await res.json()).toEqual({ notified: 0, failed: 0 });
    expect(prismaMock.guest.findMany).not.toHaveBeenCalled();
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
  });

  it("still sends a few days late, but not after the grace period", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitation({ eventDate: new Date("2026-06-10T15:00:00Z") }), // due 06-11, 4 days ago
      invitation({ id: "inv2", eventDate: new Date("2026-05-01T15:00:00Z") }), // long past
    ] as never);
    prismaMock.guest.findMany.mockResolvedValue([ana] as never);

    const res = await callRoute();
    expect(await res.json()).toEqual({ notified: 1, failed: 0 });
    expect(prismaMock.guest.findMany).toHaveBeenCalledTimes(1);
  });

  it("counts a failed WhatsApp send without throwing, but still marks the guest", async () => {
    sendWhatsAppMock.mockResolvedValue({ success: false });
    prismaMock.invitation.findMany.mockResolvedValue([invitation()] as never);
    prismaMock.guest.findMany.mockResolvedValue([ana] as never);

    const res = await callRoute();
    expect(await res.json()).toEqual({ notified: 0, failed: 1 });
    expect(prismaMock.guest.update).toHaveBeenCalled();
  });
});
