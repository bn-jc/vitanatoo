import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { PUT, DELETE } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

function tableWithInvitation(overrides = {}, invitationOverrides = {}) {
  return { id: "t1", name: "Mesa 1", capacity: 8, invitation: makeInvitation({ userId: sessionUser.id, ...invitationOverrides }), ...overrides } as never;
}

beforeEach(() => resetPrismaMock());

describe("PUT /api/tables/[id]", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "Mesa 2" } }), makeParams({ id: "t1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.table.findUnique.mockResolvedValue(tableWithInvitation({}, { userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "Mesa 2" } }), makeParams({ id: "t1" })));
    expect(res.status).toBe(401);
  });

  it("rejects an empty/too-long name", async () => {
    prismaMock.table.findUnique.mockResolvedValue(tableWithInvitation());
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "  " } }), makeParams({ id: "t1" })));
    expect(res.status).toBe(400);
  });

  it.each([0, 501, 1.5])("rejects an invalid capacity (%s)", async (capacity) => {
    prismaMock.table.findUnique.mockResolvedValue(tableWithInvitation());
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { capacity } }), makeParams({ id: "t1" })));
    expect(res.status).toBe(400);
  });

  it("updates name and capacity", async () => {
    prismaMock.table.findUnique.mockResolvedValue(tableWithInvitation());
    prismaMock.table.update.mockResolvedValue({ id: "t1", name: "Mesa 2", capacity: 10 } as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "Mesa 2", capacity: 10 } }), makeParams({ id: "t1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.table.update).toHaveBeenCalledWith({ where: { id: "t1" }, data: { name: "Mesa 2", capacity: 10 } });
  });

  it("returns 500 on a database error", async () => {
    prismaMock.table.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "Mesa 2" } }), makeParams({ id: "t1" })));
    expect(res.status).toBe(500);
  });
});

describe("DELETE /api/tables/[id]", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "t1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.table.findUnique.mockResolvedValue(tableWithInvitation({}, { userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "t1" })));
    expect(res.status).toBe(401);
  });

  it("hard-deletes the table", async () => {
    prismaMock.table.findUnique.mockResolvedValue(tableWithInvitation());
    prismaMock.table.delete.mockResolvedValue({} as never);
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "t1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.table.delete).toHaveBeenCalledWith({ where: { id: "t1" } });
  });

  it("returns 500 without the database's own words on an error", async () => {
    prismaMock.table.findUnique.mockResolvedValue(tableWithInvitation());
    prismaMock.table.delete.mockRejectedValue(new Error("constraint violation"));
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "t1" })));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe("Não foi possível apagar a mesa.");
  });
});
