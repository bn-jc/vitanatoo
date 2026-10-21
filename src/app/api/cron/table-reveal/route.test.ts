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
    seatingRevealDate: new Date("2026-06-15T00:00:00Z"),
    guests,
    ...overrides,
  };
}

function callRoute(headers: Record<string, string> = { authorization: "Bearer test-secret" }) {
  return POST(makeRequest("http://localhost/api/cron/table-reveal", { method: "POST", headers }));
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

describe("POST /api/cron/table-reveal", () => {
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

  it("queues a WhatsApp table-reveal message and starts sending after answering", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitationWithGuests([
        { id: "g1", name: "Ana", phone: "849876543", slug: "ana-silva", table: { name: "Mesa 5" } },
      ]),
    ] as never);

    const res = await callRoute();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ queued: 1 });

    expect(queueMock).toHaveBeenCalledWith({ guestId: "g1", invitationId: "inv1", kind: "tableRevealNotifiedAt", message: expect.stringContaining("Mesa 5") });
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
    expect(afterTasks).toHaveLength(1);
    await afterTasks[0]();
    expect(drainGuestMessageQueue).toHaveBeenCalledTimes(1);
  });

  it("skips an invitation whose reveal date isn't today", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      invitationWithGuests(
        [{ id: "g1", name: "Ana", phone: "849876543", slug: "ana-silva", table: { name: "Mesa 5" } }],
        { seatingRevealDate: new Date("2026-06-20T00:00:00Z") }
      ),
    ] as never);

    const res = await callRoute();
    const json = await res.json();
    expect(json).toEqual({ queued: 0 });
    expect(afterTasks).toHaveLength(0);
    expect(queueMock).not.toHaveBeenCalled();
  });
});
