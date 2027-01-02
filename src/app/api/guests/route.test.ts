import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { GET, POST } from "./route";

beforeEach(() => resetPrismaMock());

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

describe("GET /api/guests", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => GET(new Request("http://localhost/api/guests?invitationId=inv1")));
    expect(res.status).toBe(401);
  });

  it("returns 400 when invitationId is missing", async () => {
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/api/guests")));
    expect(res.status).toBe(400);
  });

  it("returns 401 when the invitation doesn't belong to the session user", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/api/guests?invitationId=inv1")));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the invitation doesn't exist", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/api/guests?invitationId=inv1")));
    expect(res.status).toBe(401);
  });

  it("returns the guest list, sorted by name, for the owner, with contact status derived from the latest sent message", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const guests = [
      { ...makeGuest({ name: "Ana" }), sentMessages: [], _count: { sentMessages: 0 } },
      {
        ...makeGuest({ name: "Bruno" }),
        sentMessages: [{ id: "m1", status: "FAILED", channel: "WHATSAPP", createdAt: new Date("2026-02-01T00:00:00Z") }],
        _count: { sentMessages: 1 }, // the invitation went out before this failed
      },
    ];
    prismaMock.guest.findMany.mockResolvedValue(guests as never);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/api/guests?invitationId=inv1")));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.findMany).toHaveBeenCalledWith({
      where: { invitationId: "inv1" },
      orderBy: { name: "asc" },
      include: {
        sentMessages: { orderBy: { createdAt: "desc" }, take: 2 },
        _count: { select: { sentMessages: { where: { status: { not: "FAILED" } } } } },
      },
    });
    const body = await res.json();
    expect(body[0]).toMatchObject({ name: "Ana", lastMessageStatus: null, lastMessageChannel: null, lastMessageAt: null, everReached: false });
    expect(body[1]).toMatchObject({ name: "Bruno", lastMessageStatus: "FAILED", lastMessageChannel: "WHATSAPP", everReached: true });
    expect(body[1]._count).toBeUndefined();
    expect(body[1].sentMessages).toBeUndefined();
  });

  it("reports a successful WhatsApp send stored with Evolution's PENDING status as SENT", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findMany.mockResolvedValue([
      { ...makeGuest({ name: "Carla" }), sentMessages: [{ id: "m2", status: "PENDING", channel: "WHATSAPP", createdAt: new Date("2026-02-01T00:00:00Z") }], _count: { sentMessages: 1 } },
    ] as never);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/api/guests?invitationId=inv1")));
    const body = await res.json();
    expect(body[0].lastMessageStatus).toBe("SENT");
  });

  it("returns 500 on a database error", async () => {
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/api/guests?invitationId=inv1")));
    expect(res.status).toBe(500);
  });
});

describe("POST /api/guests", () => {
  const body = { invitationId: "inv1", name: "Ana", count: 2, phone: "841234567" };

  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body })));
    expect(res.status).toBe(401);
  });

  it("returns 400 when invitationId is missing", async () => {
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body: { name: "Ana" } })));
    expect(res.status).toBe(400);
  });

  it("returns 401 when the invitation isn't owned by the session user", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body })));
    expect(res.status).toBe(401);
  });

  it("returns 400 for an invalid phone", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body: { ...body, phone: "123" } })));
    expect(res.status).toBe(400);
  });

  it("normalizes the phone and creates the guest", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.create.mockResolvedValue(makeGuest({ phone: "841234567" }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body })));
    expect(res.status).toBe(200);
    const createCall = prismaMock.guest.create.mock.calls[0][0];
    expect(createCall.data.phone).toBe("841234567");
  });

  it("stores companion names the owner typed, up to count - 1", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.create.mockResolvedValue(makeGuest());
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body: { ...body, companionNames: JSON.stringify(["Rui"]) } })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.create.mock.calls[0][0].data.companionNames).toBe(JSON.stringify(["Rui"]));
  });

  it("refuses more companion names than the party has room for", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body: { ...body, companionNames: JSON.stringify(["Rui", "Sara"]) } })));
    expect(res.status).toBe(400);
    expect(prismaMock.guest.create).not.toHaveBeenCalled();
  });

  it("sets phone to null when omitted rather than leaving it undefined", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.create.mockResolvedValue(makeGuest({ phone: null }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body: { invitationId: "inv1", name: "Ana" } })));
    expect(res.status).toBe(200);
    const createCall = prismaMock.guest.create.mock.calls[0][0];
    expect(createCall.data.phone).toBeNull();
  });

  it("creates the guest in one of the invitation's own groups", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guestGroup.findUnique.mockResolvedValue({ id: "grp1", name: "Amigos", invitationId: "inv1" } as never);
    prismaMock.guest.create.mockResolvedValue(makeGuest({ groupId: "grp1" }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body: { ...body, groupId: "grp1" } })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.create.mock.calls[0][0].data.groupId).toBe("grp1");
  });

  it("returns 400 for a group from another invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guestGroup.findUnique.mockResolvedValue({ id: "grp1", name: "Amigos", invitationId: "other-inv" } as never);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body: { ...body, groupId: "grp1" } })));
    expect(res.status).toBe(400);
    expect(prismaMock.guest.create).not.toHaveBeenCalled();
  });

  it("sanitizes the guest name to strip HTML/script content", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.create.mockResolvedValue(makeGuest());
    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", {
      method: "POST", body: { invitationId: "inv1", name: "<script>x</script>Ana" },
    })));
    const createCall = prismaMock.guest.create.mock.calls[0][0];
    expect(createCall.data.name).toBe("xAna");
  });

  it("returns 500 on a database error", async () => {
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body })));
    expect(res.status).toBe(500);
  });

  it("generates a slug from the guest's name plus a random suffix", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findUnique.mockResolvedValue(null);
    prismaMock.guest.create.mockResolvedValue(makeGuest({ name: "Ana" }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body })));
    expect(res.status).toBe(200);
    const createCall = prismaMock.guest.create.mock.calls[0][0];
    expect(createCall.data.slug).toMatch(/^ana-[a-z]{8}$/);
  });

  it("draws a new random suffix when the slug is already taken", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findUnique
      .mockResolvedValueOnce(makeGuest({ slug: "ana-taken" }))
      .mockResolvedValueOnce(null);
    prismaMock.guest.create.mockResolvedValue(makeGuest({ name: "Ana" }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", { method: "POST", body })));
    expect(res.status).toBe(200);
    const createCall = prismaMock.guest.create.mock.calls[0][0];
    expect(createCall.data.slug).toMatch(/^ana-[a-z]{8}$/);
    expect(prismaMock.guest.findUnique).toHaveBeenCalledTimes(2);
  });

  it("uses a custom link when provided, slugified and with a random code, instead of the name", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findUnique.mockResolvedValue(null);
    prismaMock.guest.create.mockResolvedValue(makeGuest({ name: "Mauro Cumbe e esposa" }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", {
      method: "POST", body: { invitationId: "inv1", name: "Mauro Cumbe e esposa", count: 2, slug: "Mauro Cumbe" },
    })));
    expect(res.status).toBe(200);
    const createCall = prismaMock.guest.create.mock.calls[0][0];
    expect(createCall.data.slug).toMatch(/^mauro-cumbe-[a-z]{8}$/);
    expect(createCall.data.name).toBe("Mauro Cumbe e esposa");
  });

  it("never creates a guest at the bare 'preview' segment", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findUnique.mockResolvedValue(null);
    prismaMock.guest.create.mockResolvedValue(makeGuest());
    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/api/guests", {
      method: "POST", body: { ...body, slug: "preview" },
    })));
    expect(prismaMock.guest.create.mock.calls[0][0].data.slug).toMatch(/^preview-[a-z]{8}$/);
  });
});

describe("POST /api/guests under a plan's people limit (shared app)", () => {
  const add = (count: number) => withSession({ user: sessionUser }, () =>
    POST(makeRequest("http://localhost/api/guests", { method: "POST", body: { invitationId: "inv1", name: "Ana", count } })));

  beforeEach(() => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    prismaMock.invitation.findUnique.mockResolvedValue({ ...makeInvitation({ userId: sessionUser.id }), plan: { id: "p1", name: "Essencial", guestLimit: 120 } } as never);
    prismaMock.guest.create.mockResolvedValue(makeGuest());
    prismaMock.guest.aggregate.mockResolvedValue({ _sum: { count: 118 } } as never);
  });
  afterEach(() => vi.unstubAllEnvs());

  it("adds a party that still fits", async () => {
    expect((await add(2)).status).toBe(200);
  });

  it("refuses one that would go over, counting their whole party", async () => {
    const res = await add(3);
    expect(res.status).toBe(403);
    expect((await res.json()).error).toContain("até 120 pessoas");
    expect(prismaMock.guest.create).not.toHaveBeenCalled();
  });
});
