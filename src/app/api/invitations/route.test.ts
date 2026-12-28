import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { GET, POST } from "./route";
import { logError } from "@/lib/logger";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana" };

beforeEach(() => {
  resetPrismaMock();
  prismaMock.guest.findMany.mockResolvedValue([]);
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

  it("adds each invitation's people counts (confirmed, pending, total) from one query, counting only who's coming", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([
      makeInvitation({ id: "sat", userId: sessionUser.id }),
      makeInvitation({ id: "sun", userId: sessionUser.id }),
    ]);
    prismaMock.guest.findMany.mockResolvedValue([
      { invitationId: "sat", status: "CONFIRMED", count: 5, attendingCount: null },
      { invitationId: "sat", status: "CONFIRMED", count: 4, attendingCount: 3 },
      { invitationId: "sat", status: "PENDING", count: 6, attendingCount: null },
      { invitationId: "sat", status: "DECLINED", count: 1, attendingCount: null },
    ] as never);
    const res = await withSession({ user: sessionUser }, () => GET());
    const json = await res.json();
    expect(prismaMock.guest.findMany).toHaveBeenCalledWith({
      where: { invitationId: { in: ["sat", "sun"] } },
      select: { invitationId: true, status: true, count: true, attendingCount: true },
    });
    expect(json[0].guestStats).toEqual({ total: 16, confirmed: 8, pending: 6 });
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

describe("POST /api/invitations on the shared app, with plans", () => {
  const body = { title: "Sábado", brideName: "Ana", groomName: "Bruno", status: "PUBLISHED" };
  const create = () => withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));

  beforeEach(() => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
  });
  afterEach(() => vi.unstubAllEnvs());

  it("without a plan, creates it as a draft even when the wizard asks to publish", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ plan: null } as never);
    expect((await create()).status).toBe(200);
    expect(prismaMock.invitation.create.mock.calls[0][0].data.status).toBe("DRAFT");
  });

  const accountPlan = (invitationLimit: number) => {
    const plan = { id: "p1", name: "Completo", eventType: "wedding", invitationLimit, guestLimit: 300 };
    prismaMock.user.findUnique.mockResolvedValue({ plan } as never);
    prismaMock.plan.findUnique.mockResolvedValue(plan as never);
    prismaMock.invitation.count.mockResolvedValue(1);
  };

  it("takes the account's own plan while it covers another, as a draft too: publishing fixes the names", async () => {
    accountPlan(2);
    expect((await create()).status).toBe(200);
    expect(prismaMock.invitation.create.mock.calls[0][0].data).toMatchObject({ status: "DRAFT", planId: "p1" });
  });

  it("past the account plan's number, starts as a draft with no plan", async () => {
    accountPlan(1);
    expect((await create()).status).toBe(200);
    const data = prismaMock.invitation.create.mock.calls[0][0].data;
    expect(data.status).toBe("DRAFT");
    expect(data).not.toHaveProperty("planId");
  });

  it("never takes a plan, or anything of the account's, from the request", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ plan: null } as never);
    const cheeky = { ...body, planId: "p1", extraGuests: 500, extraDateOfId: "x", oldTerms: true, publishedAt: null, plan: { connect: { id: "p1" } }, user: { update: { planId: "p1" } } };
    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: cheeky })));
    const data = prismaMock.invitation.create.mock.calls[0][0].data;
    for (const key of ["planId", "extraGuests", "extraDateOfId", "oldTerms", "publishedAt", "plan", "user"]) expect(data).not.toHaveProperty(key);
  });
});
