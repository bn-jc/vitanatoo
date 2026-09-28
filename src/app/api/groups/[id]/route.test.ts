import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { PUT, DELETE } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana" };

function groupWithInvitation(invitationOverrides = {}) {
  return { id: "grp1", name: "Amigos", invitationId: "inv1", invitation: makeInvitation({ userId: sessionUser.id, ...invitationOverrides }) } as never;
}

const put = (body: unknown) =>
  withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "grp1" })));

beforeEach(() => resetPrismaMock());

describe("PUT /api/groups/[id]", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "X" } }), makeParams({ id: "grp1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 for someone else's group", async () => {
    prismaMock.guestGroup.findUnique.mockResolvedValue(groupWithInvitation({ userId: "someone-else" }));
    const res = await put({ name: "Amigos do Noivo" });
    expect(res.status).toBe(401);
  });

  it("rejects a blank name", async () => {
    prismaMock.guestGroup.findUnique.mockResolvedValue(groupWithInvitation());
    const res = await put({ name: "" });
    expect(res.status).toBe(400);
  });

  it("rejects a name another group of the invitation already uses", async () => {
    prismaMock.guestGroup.findUnique.mockResolvedValue(groupWithInvitation());
    prismaMock.guestGroup.findMany.mockResolvedValue([{ name: "Trabalho" }] as never);
    const res = await put({ name: "TRABALHO" });
    expect(res.status).toBe(400);
    expect(prismaMock.guestGroup.findMany).toHaveBeenCalledWith({
      where: { invitationId: "inv1", NOT: { id: "grp1" } },
      select: { name: true },
    });
  });

  it("renames the group", async () => {
    prismaMock.guestGroup.findUnique.mockResolvedValue(groupWithInvitation());
    prismaMock.guestGroup.findMany.mockResolvedValue([]);
    prismaMock.guestGroup.update.mockResolvedValue({ id: "grp1", name: "Amigos do Noivo" } as never);
    const res = await put({ name: "Amigos do Noivo" });
    expect(res.status).toBe(200);
    expect(prismaMock.guestGroup.update).toHaveBeenCalledWith({ where: { id: "grp1" }, data: { name: "Amigos do Noivo" } });
  });
});

describe("DELETE /api/groups/[id]", () => {
  it("returns 401 for someone else's group", async () => {
    prismaMock.guestGroup.findUnique.mockResolvedValue(groupWithInvitation({ userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "grp1" })));
    expect(res.status).toBe(401);
    expect(prismaMock.guestGroup.delete).not.toHaveBeenCalled();
  });

  it("deletes the group", async () => {
    prismaMock.guestGroup.findUnique.mockResolvedValue(groupWithInvitation());
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "grp1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guestGroup.delete).toHaveBeenCalledWith({ where: { id: "grp1" } });
    expect(prismaMock.guest.delete).not.toHaveBeenCalled();
  });
});
