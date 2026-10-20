import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/integrations", () => ({ checkWhatsAppStatus: vi.fn() }));
vi.mock("@/lib/rsvp-reply-queue", () => ({ drainRsvpReplyQueue: vi.fn() }));
const afterTasks = vi.hoisted(() => [] as Array<() => unknown>);
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => unknown) => { afterTasks.push(task); },
}));

import { withSession, makeParams } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { checkWhatsAppStatus } from "@/lib/integrations";
import { drainRsvpReplyQueue } from "@/lib/rsvp-reply-queue";
import { GET, POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };
const req = () => new Request("http://localhost/x") as never;

beforeEach(() => {
  resetPrismaMock();
  afterTasks.length = 0;
  vi.mocked(drainRsvpReplyQueue).mockReset();
  vi.mocked(checkWhatsAppStatus).mockReset().mockResolvedValue({ state: "connected" });
});

describe("GET /api/invitations/[id]/rsvp-replies", () => {
  it("returns 401 to anyone but the owner", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => GET(req(), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("lists the waiting replies with the guest's name, oldest first", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.queuedRsvpReply.findMany.mockResolvedValue([
      { id: "q1", guestId: "g1", status: "CONFIRMED", createdAt: new Date("2026-06-01T10:00:00Z"), guest: { name: "Rui" } },
    ] as never);
    const res = await withSession({ user: sessionUser }, () => GET(req(), makeParams({ id: "inv1" })));
    expect(await res.json()).toEqual([{ id: "q1", guestId: "g1", status: "CONFIRMED", createdAt: "2026-06-01T10:00:00.000Z", guestName: "Rui" }]);
    expect(prismaMock.queuedRsvpReply.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { invitationId: "inv1" }, orderBy: { createdAt: "asc" } }));
  });
});

describe("POST /api/invitations/[id]/rsvp-replies", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(req(), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
    expect(afterTasks).toHaveLength(0);
  });

  it("refuses while WhatsApp is still down", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    vi.mocked(checkWhatsAppStatus).mockResolvedValue({ state: "error" });
    const res = await withSession({ user: sessionUser }, () => POST(req(), makeParams({ id: "inv1" })));
    expect(res.status).toBe(409);
    expect(afterTasks).toHaveLength(0);
  });

  it("starts sending after answering", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const res = await withSession({ user: sessionUser }, () => POST(req(), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
    expect(drainRsvpReplyQueue).not.toHaveBeenCalled();
    await afterTasks[0]();
    expect(drainRsvpReplyQueue).toHaveBeenCalledTimes(1);
  });
});
