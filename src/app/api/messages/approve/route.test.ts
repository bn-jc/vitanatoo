import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana" };
const post = (body: unknown, session: unknown = { user: sessionUser }) =>
  withSession(session as never, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));

beforeEach(() => {
  resetPrismaMock();
  prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ id: "inv1", userId: "owner1" }));
});

describe("POST /api/messages/approve", () => {
  it("returns 401 with no session or for someone else's invitation", async () => {
    expect((await post({ invitationId: "inv1" }, null)).status).toBe(401);
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "other" }));
    expect((await post({ invitationId: "inv1" })).status).toBe(401);
    expect(prismaMock.message.updateMany).not.toHaveBeenCalled();
  });

  it("approves every waiting message of the invitation in one query", async () => {
    prismaMock.message.updateMany.mockResolvedValue({ count: 3 });
    const res = await post({ invitationId: "inv1" });
    expect(await res.json()).toEqual({ updated: 3 });
    expect(prismaMock.message.updateMany).toHaveBeenCalledWith({ where: { invitationId: "inv1", approved: false }, data: { approved: true } });
  });

  it("can be limited to some messages", async () => {
    prismaMock.message.updateMany.mockResolvedValue({ count: 1 });
    await post({ invitationId: "inv1", messageIds: ["m1"] });
    expect(prismaMock.message.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { invitationId: "inv1", approved: false, id: { in: ["m1"] } } }));
  });

  it("approves the waiting messages of every invitation a shared mural shows", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ id: "inv1", userId: "owner1", shareGuestbook: true }));
    prismaMock.invitation.findMany.mockResolvedValue([{ id: "inv1" }, { id: "inv2" }] as never);
    prismaMock.message.updateMany.mockResolvedValue({ count: 2 });
    await post({ invitationId: "inv1" });
    expect(prismaMock.invitation.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "owner1", shareGuestbook: true } }));
    expect(prismaMock.message.updateMany).toHaveBeenCalledWith({ where: { invitationId: { in: ["inv1", "inv2"] }, approved: false }, data: { approved: true } });
  });
});
