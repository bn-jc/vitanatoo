import { describe, it, expect, beforeEach, vi, type Mock } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { GET, POST } from "./route";
import { logError } from "@/lib/logger";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana" };

// guest.groupBy's generic signature defeats the deep mock's typing.
const guestGroupByMock = () => prismaMock.guest.groupBy as unknown as Mock;

beforeEach(() => {
  resetPrismaMock();
  guestGroupByMock().mockResolvedValue([]);
});

describe("GET /api/invitations", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => GET());
    expect(res.status).toBe(401);
  });

  it("returns the session user's invitations", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([makeInvitation({ userId: sessionUser.id })]);
    const res = await withSession({ user: sessionUser }, () => GET());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toHaveLength(1);
    expect(prismaMock.invitation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: sessionUser.id } })
    );
  });

  it("adds each invitation's people counts (confirmed, pending, total) from one grouped query", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      makeInvitation({ id: "sat", userId: sessionUser.id }),
      makeInvitation({ id: "sun", userId: sessionUser.id }),
    ]);
    guestGroupByMock().mockResolvedValue([
      { invitationId: "sat", status: "CONFIRMED", _sum: { count: 9 } },
      { invitationId: "sat", status: "PENDING", _sum: { count: 6 } },
      { invitationId: "sat", status: "DECLINED", _sum: { count: 1 } },
      { invitationId: "sun", status: "PENDING", _sum: { count: null } },
    ]);
    const res = await withSession({ user: sessionUser }, () => GET());
    const json = await res.json();
    expect(prismaMock.guest.groupBy).toHaveBeenCalledWith({
      by: ["invitationId", "status"],
      where: { invitationId: { in: ["sat", "sun"] } },
      _sum: { count: true },
    });
    expect(json[0].guestStats).toEqual({ total: 16, confirmed: 9, pending: 6 });
    expect(json[1].guestStats).toEqual({ total: 0, confirmed: 0, pending: 0 });
  });

  it("returns 500 and logs on a database error", async () => {
    prismaMock.invitation.findMany.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => GET());
    expect(res.status).toBe(500);
    expect(logError).toHaveBeenCalledWith("Fetch invitations", expect.any(Error));
  });
});

describe("POST /api/invitations", () => {
  const body = { title: "My Wedding", brideName: "Ana", groomName: "Bruno" };

  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(401);
  });

  it("allows creating a second (or further) invitation for the same user — a couple can have several events", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(200);
    expect(prismaMock.invitation.create).toHaveBeenCalled();
  });

  it("accepts an event date in the past", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, eventDate: "2020-01-01T00:00:00.000Z" } })));
    expect(res.status).toBe(200);
  });

  it("accepts an event date more than 60 days out — there's no upper bound, the owner sets whatever date they please", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, eventDate: "2030-12-31T00:00:00.000Z" } })));
    expect(res.status).toBe(200);
  });

  it("creates the invitation owned by the session user, with an auto-generated slug", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    const createCall = prismaMock.invitation.create.mock.calls[0][0];
    expect(createCall.data.userId).toBe(sessionUser.id);
    expect(createCall.data.slug).toBe("my-wedding");
    expect(createCall.data.previewCode).toMatch(/^[a-z]{8}$/);
  });

  it("suffixes the slug when the title collides with another invitation's slug", async () => {
    prismaMock.invitation.findUnique
      .mockResolvedValueOnce({ id: "other-inv" } as never)
      .mockResolvedValueOnce(null);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    const createCall = prismaMock.invitation.create.mock.calls[0][0];
    expect(createCall.data.slug).toBe("my-wedding-2");
  });

  it("returns 500 and logs on a database error", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    prismaMock.invitation.create.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(500);
    expect(logError).toHaveBeenCalledWith("Create invitation", expect.any(Error));
  });
});
