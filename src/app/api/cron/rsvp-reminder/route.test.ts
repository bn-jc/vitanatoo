import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsApp: vi.fn() }));

import { makeRequest } from "@/test/apiTestUtils";
import { sendWhatsApp } from "@/lib/whatsapp";
import { POST } from "./route";

const sendWhatsAppMock = vi.mocked(sendWhatsApp);

function invitationWithGuests(guests: unknown[], overrides: Record<string, unknown> = {}) {
  return {
    id: "inv1",
    slug: "sabado",
    brideName: "Maria",
    groomName: "João",
    rsvpDeadlineDate: new Date("2026-06-18T00:00:00Z"), // 3 days after "today" below
    nudgeTemplate: null,
    guests,
    ...overrides,
  };
}

function callRoute(headers: Record<string, string> = { authorization: "Bearer test-secret" }) {
  return POST(makeRequest("http://localhost/api/cron/rsvp-reminder", { method: "POST", headers }));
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

describe("POST /api/cron/rsvp-reminder", () => {
  it("returns 401 without the correct bearer secret", async () => {
    const res = await callRoute({ authorization: "Bearer wrong" });
    expect(res.status).toBe(401);
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
  });

  it("returns 500 when CRON_SECRET isn't configured", async () => {
    delete process.env.CRON_SECRET;
  delete process.env.APP_URL;
    const res = await callRoute();
    expect(res.status).toBe(500);
  });

  it("sends the default nudge WhatsApp reminder and marks the guest notified", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitationWithGuests([
        { id: "g1", name: "Ana", phone: "849876543", slug: "ana-silva", count: 1 },
      ]),
    ] as never);

    const res = await callRoute();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ notified: 1, failed: 0 });

    expect(sendWhatsAppMock).toHaveBeenCalledWith({
      recipient: "849876543",
      message: expect.stringContaining("O prazo para confirmares presença no nosso casamento está a terminar"),
      template: expect.objectContaining({ name: "vitana_lembrete_convite" }),
    });
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ guestId: "g1", channel: "WHATSAPP", status: "SENT" }),
      })
    );
    expect(prismaMock.guest.update).toHaveBeenCalledWith({
      where: { id: "g1" },
      data: { rsvpReminderNotifiedAt: expect.any(Date) },
    });
  });

  it("leaves out guests the owner messaged successfully in the last 3 days", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([] as never);

    await callRoute();

    expect(prismaMock.invitation.findMany).toHaveBeenCalledWith(expect.objectContaining({
      select: expect.objectContaining({
        guests: expect.objectContaining({
          where: expect.objectContaining({
            sentMessages: { none: { status: "SENT", createdAt: { gte: new Date("2026-06-12T00:00:00Z") } } },
          }),
        }),
      }),
    }));
  });

  it("renders the invitation's custom nudgeTemplate when set", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitationWithGuests(
        [{ id: "g1", name: "Ana", phone: "849876543", slug: "ana-silva", count: 1 }],
        { nudgeTemplate: "Oi {{nome}}! Falta confirmares: {{link}}" }
      ),
    ] as never);

    await callRoute();

    expect(sendWhatsAppMock).toHaveBeenCalledWith({
      recipient: "849876543",
      message: expect.stringContaining("Oi Ana! Falta confirmares: https://vitana.rsvp/sabado/ana-silva"),
      template: expect.objectContaining({ name: "vitana_lembrete_convite" }),
    });
  });

  it("skips an invitation whose reminder trigger date isn't today", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitationWithGuests(
        [{ id: "g1", name: "Ana", phone: "849876543", slug: "ana-silva", count: 1 }],
        { rsvpDeadlineDate: new Date("2026-06-30T00:00:00Z") }
      ),
    ] as never);

    const res = await callRoute();
    const json = await res.json();
    expect(json).toEqual({ notified: 0, failed: 0 });
    expect(sendWhatsAppMock).not.toHaveBeenCalled();
  });

  it("counts a failed WhatsApp send without throwing, but still marks the guest notified", async () => {
    sendWhatsAppMock.mockResolvedValue({ success: false });
    prismaMock.invitation.findMany.mockResolvedValue([
      invitationWithGuests([
        { id: "g1", name: "Ana", phone: "849876543", slug: "ana-silva", count: 1 },
      ]),
    ] as never);

    const res = await callRoute();
    const json = await res.json();
    expect(json).toEqual({ notified: 0, failed: 1 });
    expect(prismaMock.guest.update).toHaveBeenCalled();
  });
});
