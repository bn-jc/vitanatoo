import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { GET, POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => resetPrismaMock());

describe("GET /api/tables", () => {
  it("returns 400 when invitationId is missing", async () => {
    const res = await GET(new Request("http://localhost/x"));
    expect(res.status).toBe(400);
  });

  it("returns the tables for the invitation, sorted by name", async () => {
    prismaMock.table.findMany.mockResolvedValue([]);
    prismaMock.guest.findMany.mockResolvedValue([]);
    const res = await GET(new Request("http://localhost/x?invitationId=inv1"));
    expect(res.status).toBe(200);
    expect(prismaMock.table.findMany).toHaveBeenCalledWith({ where: { invitationId: "inv1" }, orderBy: { name: "asc" } });
  });

  it("adds how many people sit at each table — counts only, never who", async () => {
    prismaMock.table.findMany.mockResolvedValue([
      { id: "t1", name: "Alegria", capacity: 8, invitationId: "inv1" },
      { id: "t2", name: "Paz", capacity: 10, invitationId: "inv1" },
    ] as never);
    // A party of 4 where only 3 are coming takes 3 seats.
    prismaMock.guest.findMany.mockResolvedValue([
      { tableId: "t1", status: "CONFIRMED", count: 2, attendingCount: null },
      { tableId: "t1", status: "CONFIRMED", count: 4, attendingCount: 3 },
    ] as never);
    const res = await GET(new Request("http://localhost/x?invitationId=inv1"));
    const body = await res.json();
    expect(body.map((t: { name: string; seated: number }) => [t.name, t.seated])).toEqual([["Alegria", 5], ["Paz", 0]]);
    expect(prismaMock.guest.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { invitationId: "inv1", tableId: { not: null }, status: { not: "DECLINED" } },
    }));
    expect(JSON.stringify(body)).not.toMatch(/guest/i);
  });

  it("returns 500 on a database error", async () => {
    prismaMock.table.findMany.mockRejectedValue(new Error("db down"));
    const res = await GET(new Request("http://localhost/x?invitationId=inv1"));
    expect(res.status).toBe(500);
  });
});

describe("POST /api/tables", () => {
  const body = { invitationId: "inv1", name: "Mesa 1", capacity: 8 };

  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(401);
  });

  it("returns 400 when invitationId is missing", async () => {
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { name: "Mesa 1" } })));
    expect(res.status).toBe(400);
  });

  it("returns 401 when the invitation isn't owned by the session user", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(401);
  });

  it("creates the table", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.table.create.mockResolvedValue({ id: "t1", ...body } as never);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(200);
    expect(prismaMock.table.create).toHaveBeenCalledWith({ data: body });
  });

  it("ignores a `seated` count sent back from GET", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.table.create.mockResolvedValue({ id: "t1", ...body } as never);
    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, seated: 4 } })));
    expect(prismaMock.table.create).toHaveBeenCalledWith({ data: body });
  });

  it("returns 500 on a database error", async () => {
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(500);
  });
});
