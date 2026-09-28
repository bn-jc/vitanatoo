import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana" };

const post = (body: unknown) => withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));

beforeEach(() => resetPrismaMock());

describe("POST /api/groups/assign", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} })));
    expect(res.status).toBe(401);
  });

  it("rejects an empty selection", async () => {
    const res = await post({ invitationId: "inv1", guestIds: [], groupId: "grp1" });
    expect(res.status).toBe(400);
  });

  it("returns 401 for someone else's invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    const res = await post({ invitationId: "inv1", guestIds: ["g1"], groupId: "grp1" });
    expect(res.status).toBe(401);
    expect(prismaMock.guest.updateMany).not.toHaveBeenCalled();
  });

  it("rejects a group from another invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guestGroup.findUnique.mockResolvedValue({ id: "grp1", name: "Amigos", invitationId: "other-inv" } as never);
    const res = await post({ invitationId: "inv1", guestIds: ["g1"], groupId: "grp1" });
    expect(res.status).toBe(400);
    expect(prismaMock.guest.updateMany).not.toHaveBeenCalled();
  });

  it("moves only this invitation's guests into the group", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guestGroup.findUnique.mockResolvedValue({ id: "grp1", name: "Amigos", invitationId: "inv1" } as never);
    prismaMock.guest.updateMany.mockResolvedValue({ count: 2 });
    const res = await post({ invitationId: "inv1", guestIds: ["g1", "g2"], groupId: "grp1" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ updated: 2 });
    expect(prismaMock.guest.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["g1", "g2"] }, invitationId: "inv1" },
      data: { groupId: "grp1" },
    });
  });

  it("clears the group with groupId null", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.updateMany.mockResolvedValue({ count: 1 });
    const res = await post({ invitationId: "inv1", guestIds: ["g1"], groupId: null });
    expect(res.status).toBe(200);
    expect(prismaMock.guestGroup.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.guest.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["g1"] }, invitationId: "inv1" },
      data: { groupId: null },
    });
  });
});
