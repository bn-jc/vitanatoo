import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/guest-message-queue", () => ({ queueGuestMessage: vi.fn(), drainGuestMessageQueue: vi.fn() }));
const afterTasks = vi.hoisted(() => [] as Array<() => unknown>);
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => unknown) => { afterTasks.push(task); },
}));

import { makeRequest } from "@/test/apiTestUtils";
import { queueGuestMessage, drainGuestMessageQueue } from "@/lib/guest-message-queue";
import { POST } from "./route";

const queueMock = vi.mocked(queueGuestMessage);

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
  queueMock.mockReset().mockResolvedValue(undefined);
  vi.mocked(drainGuestMessageQueue).mockReset();
  afterTasks.length = 0;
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
    expect(queueMock).not.toHaveBeenCalled();
  });

  it("returns 500 when CRON_SECRET isn't configured", async () => {
    delete process.env.CRON_SECRET;
  delete process.env.APP_URL;
    const res = await callRoute();
    expect(res.status).toBe(500);
  });

  it("queues the default nudge WhatsApp reminder and starts sending after answering", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitationWithGuests([
        { id: "g1", name: "Ana", phone: "849876543", slug: "ana-silva", count: 1 },
      ]),
    ] as never);

    const res = await callRoute();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ queued: 1 });

    expect(queueMock).toHaveBeenCalledWith({ guestId: "g1", invitationId: "inv1", kind: "rsvpReminderNotifiedAt", message: expect.stringContaining("O prazo para confirmares presença no nosso casamento está a terminar") });
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
    expect(afterTasks).toHaveLength(1);
    await afterTasks[0]();
    expect(drainGuestMessageQueue).toHaveBeenCalledTimes(1);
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

    expect(queueMock).toHaveBeenCalledWith({ guestId: "g1", invitationId: "inv1", kind: "rsvpReminderNotifiedAt", message: expect.stringContaining("Oi Ana! Falta confirmares: https://vitana.rsvp/sabado/ana-silva") });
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
    expect(json).toEqual({ queued: 0 });
    expect(afterTasks).toHaveLength(0);
    expect(queueMock).not.toHaveBeenCalled();
  });
});
