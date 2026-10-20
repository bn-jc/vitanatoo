import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/integrations", () => ({ checkWhatsAppStatus: vi.fn() }));
vi.mock("@/lib/rsvp-reply-queue", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rsvp-reply-queue")>()),
  drainRsvpReplyQueue: vi.fn(),
}));
const afterTasks = vi.hoisted(() => [] as Array<() => unknown>);
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => unknown) => { afterTasks.push(task); },
}));

import { withSession, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { checkWhatsAppStatus } from "@/lib/integrations";
import { drainRsvpReplyQueue } from "@/lib/rsvp-reply-queue";
import { POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };
const statusMock = vi.mocked(checkWhatsAppStatus);
const call = (body: unknown) =>
  withSession({ user: sessionUser }, () =>
    POST(new Request("http://localhost/x", { method: "POST", body: JSON.stringify(body) }) as never, makeParams({ id: "inv1" })));

beforeEach(() => {
  resetPrismaMock();
  afterTasks.length = 0;
  vi.mocked(drainRsvpReplyQueue).mockReset();
  statusMock.mockReset().mockResolvedValue({ state: "connected" });
  prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ id: "inv1", userId: sessionUser.id }));
  prismaMock.guest.findMany.mockResolvedValue([
    makeGuest({ id: "a", name: "Rui", phone: "841111111", status: "CONFIRMED", invitationId: "inv1" }),
    makeGuest({ id: "b", name: "Sara", phone: "842222222", status: "DECLINED", invitationId: "inv1" }),
    makeGuest({ id: "c", name: "Tó", phone: "843333333", status: "PENDING", invitationId: "inv1" }),
    makeGuest({ id: "d", name: "Zé", phone: null, status: "CONFIRMED", invitationId: "inv1" }),
  ]);
});

describe("POST /api/invitations/[id]/rsvp-replies/resend", () => {
  it("returns 401 to anyone but the owner", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    expect((await call({ guestIds: ["a"] })).status).toBe(401);
  });

  it("refuses a missing or empty list", async () => {
    expect((await call({})).status).toBe(400);
    expect((await call({ guestIds: [] })).status).toBe(400);
  });

  it("queues the reply to each answered guest with a phone, only among this invitation's guests, and starts sending", async () => {
    const res = await call({ guestIds: ["a", "b", "c", "d"] });
    expect(await res.json()).toEqual({ queued: 2, skipped: 2, sending: true });
    expect(prismaMock.guest.findMany).toHaveBeenCalledWith({ where: { id: { in: ["a", "b", "c", "d"] }, invitationId: "inv1" } });
    const upserts = prismaMock.queuedRsvpReply.upsert.mock.calls.map(([args]) => args.create);
    expect(upserts).toMatchObject([{ guestId: "a", status: "CONFIRMED" }, { guestId: "b", status: "DECLINED" }]);
    expect(upserts[0].message).toContain("Rui");
    await afterTasks[0]();
    expect(drainRsvpReplyQueue).toHaveBeenCalledTimes(1);
  });

  it("keeps them queued for later while WhatsApp is down", async () => {
    statusMock.mockResolvedValue({ state: "error" });
    const res = await call({ guestIds: ["a"] });
    expect(await res.json()).toMatchObject({ queued: 2, sending: false });
    expect(afterTasks).toHaveLength(0);
  });

  it("refuses when WhatsApp isn't set up, since nothing would send them", async () => {
    statusMock.mockResolvedValue({ state: "not_configured" });
    expect((await call({ guestIds: ["a"] })).status).toBe(409);
    expect(prismaMock.queuedRsvpReply.upsert).not.toHaveBeenCalled();
  });
});
