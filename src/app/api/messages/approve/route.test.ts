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

  it("refuses an invitationId that isn't a plain string (no Prisma filter objects)", async () => {
    const res = await post({ invitationId: { not: "" } });
    expect(res.status).toBe(400);
    expect(prismaMock.message.updateMany).not.toHaveBeenCalled();
  });

  it("refuses messageIds that aren't a list of strings", async () => {
    expect((await post({ invitationId: "inv1", messageIds: [{ not: "" }] })).status).toBe(400);
    expect((await post({ invitationId: "inv1", messageIds: { in: ["m1"] } })).status).toBe(400);
    expect(prismaMock.message.updateMany).not.toHaveBeenCalled();
  });

  it("can be limited to some messages", async () => {
    prismaMock.message.updateMany.mockResolvedValue({ count: 1 });
    await post({ invitationId: "inv1", messageIds: ["m1"] });
    expect(prismaMock.message.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { invitationId: "inv1", approved: false, id: { in: ["m1"] } } }));
  });
});
