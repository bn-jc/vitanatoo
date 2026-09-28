import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { GET, POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana" };

beforeEach(() => resetPrismaMock());

describe("GET /api/groups", () => {
  it("returns 401 with no session (groups are never public)", async () => {
    const res = await withSession(null, () => GET(new Request("http://localhost/x?invitationId=inv1")));
    expect(res.status).toBe(401);
  });

  it("returns 400 when invitationId is missing", async () => {
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x")));
    expect(res.status).toBe(400);
  });

  it("returns 401 for someone else's invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x?invitationId=inv1")));
    expect(res.status).toBe(401);
  });

  it("returns the invitation's groups in creation order", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guestGroup.findMany.mockResolvedValue([{ id: "grp1", name: "Amigos" }] as never);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x?invitationId=inv1")));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([{ id: "grp1", name: "Amigos" }]);
    expect(prismaMock.guestGroup.findMany).toHaveBeenCalledWith({
      where: { invitationId: "inv1" },
      orderBy: [{ createdAt: "asc" }, { name: "asc" }],
    });
  });
});

describe("POST /api/groups", () => {
  const post = (body: unknown) => withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));

  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { invitationId: "inv1", name: "Amigos" } })));
    expect(res.status).toBe(401);
  });

  it("returns 401 for someone else's invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    const res = await post({ invitationId: "inv1", name: "Amigos" });
    expect(res.status).toBe(401);
    expect(prismaMock.guestGroup.create).not.toHaveBeenCalled();
  });

  it("rejects a blank name", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const res = await post({ invitationId: "inv1", name: "   " });
    expect(res.status).toBe(400);
  });

  it("rejects a name already used in this invitation, ignoring case", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guestGroup.findMany.mockResolvedValue([{ name: "Amigos" }] as never);
    const res = await post({ invitationId: "inv1", name: "amigos" });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Já existe um grupo com este nome.");
  });

  it("creates the group with a cleaned-up name", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guestGroup.findMany.mockResolvedValue([]);
    prismaMock.guestGroup.create.mockResolvedValue({ id: "grp1", name: "Família da Noiva", invitationId: "inv1" } as never);
    const res = await post({ invitationId: "inv1", name: " Família  da Noiva ", extra: "ignored" });
    expect(res.status).toBe(200);
    expect(prismaMock.guestGroup.create).toHaveBeenCalledWith({ data: { invitationId: "inv1", name: "Família da Noiva" } });
  });
});
