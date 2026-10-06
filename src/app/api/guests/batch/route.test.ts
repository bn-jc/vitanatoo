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

describe("POST /api/guests/batch", () => {
  it("returns 401 with no session", async () => {
    expect((await post({ invitationId: "inv1", guestIds: ["g1"], action: "delete" }, null)).status).toBe(401);
  });

  it("returns 401 for someone else's invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    expect((await post({ invitationId: "inv1", guestIds: ["g1"], action: "delete" })).status).toBe(401);
    expect(prismaMock.guest.deleteMany).not.toHaveBeenCalled();
  });

  it("rejects an empty selection", async () => {
    expect((await post({ invitationId: "inv1", guestIds: [], action: "delete" })).status).toBe(400);
  });

  it("deletes only this invitation's guests, in one query", async () => {
    prismaMock.guest.deleteMany.mockResolvedValue({ count: 2 });
    const res = await post({ invitationId: "inv1", guestIds: ["g1", "g2"], action: "delete" });
    expect(await res.json()).toEqual({ updated: 2 });
    expect(prismaMock.guest.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["g1", "g2"] }, invitationId: "inv1" } });
  });

  it("sets the answer, rejecting unknown ones", async () => {
    expect((await post({ invitationId: "inv1", guestIds: ["g1"], action: "status", status: "MAYBE" })).status).toBe(400);
    prismaMock.guest.updateMany.mockResolvedValue({ count: 1 });
    await post({ invitationId: "inv1", guestIds: ["g1"], action: "status", status: "DECLINED" });
    expect(prismaMock.guest.updateMany).toHaveBeenCalledWith({ where: { id: { in: ["g1"] }, invitationId: "inv1" }, data: { status: "DECLINED" } });
  });

  it("seats guests only at one of this invitation's tables", async () => {
    prismaMock.table.findUnique.mockResolvedValue({ id: "t9", invitationId: "other" } as never);
    expect((await post({ invitationId: "inv1", guestIds: ["g1"], action: "table", tableId: "t9" })).status).toBe(400);

    prismaMock.table.findUnique.mockResolvedValue({ id: "t1", invitationId: "inv1" } as never);
    prismaMock.guest.updateMany.mockResolvedValue({ count: 1 });
    await post({ invitationId: "inv1", guestIds: ["g1"], action: "table", tableId: "t1" });
    expect(prismaMock.guest.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({ data: { tableId: "t1" } }));
  });

  it("unseats guests with tableId null", async () => {
    prismaMock.guest.updateMany.mockResolvedValue({ count: 1 });
    await post({ invitationId: "inv1", guestIds: ["g1"], action: "table", tableId: null });
    expect(prismaMock.guest.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { tableId: null } }));
  });
});
