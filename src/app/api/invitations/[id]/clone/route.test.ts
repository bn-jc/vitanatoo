import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { POST } from "./route";
import { logError } from "@/lib/logger";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana" };

beforeEach(() => {
  resetPrismaMock();
  prismaMock.$transaction.mockImplementation(
    ((cb: (tx: typeof prismaMock) => unknown) => cb(prismaMock)) as unknown as typeof prismaMock.$transaction
  );
  // Slug-uniqueness lookups (by `slug`) find nothing taken unless a test says otherwise.
  prismaMock.guest.findUnique.mockResolvedValue(null);
});

/** Wires prisma.invitation.findUnique so the `{ where: { id } }` lookup in
 * the route returns the source invitation (with guests/tables), while any
 * `{ where: { slug } }` lookup (from generateUniqueEventSlug's collision
 * check) reports the slug as free. */
function mockSource(overrides: Parameters<typeof makeInvitation>[0] = {}, guests: ReturnType<typeof makeGuest>[] = [], tables: Record<string, unknown>[] = [], guestGroups: Record<string, unknown>[] = []) {
  const invitation = { ...makeInvitation({ userId: sessionUser.id, ...overrides }), guests, tables, guestGroups };
  prismaMock.invitation.findUnique.mockImplementation(((args: { where?: { id?: string } }) =>
    Promise.resolve(args?.where?.id !== undefined ? invitation : null)
  ) as never);
  return invitation;
}

describe("POST /api/invitations/[id]/clone", () => {
  it("adds another day of the same event: its date, linked to the main one, with no plan or publishing of its own", async () => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    mockSource({
      id: "sab", planId: "p1", publishedAt: new Date(), oldTerms: true, eventDate: new Date("2099-10-10"),
      rsvpDeadlineDate: new Date("2099-10-01"), registryRevealDate: new Date("2099-10-09"),
    });
    prismaMock.user.findUnique.mockResolvedValue({ plan: null } as never);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation() as never);
    const add = (body: object) => withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body }), makeParams({ id: "sab" })));
    expect((await add({ title: "Lobolo", extraDate: true, eventDate: "2099-09-20" })).status).toBe(200);
    const { data } = prismaMock.invitation.create.mock.calls[0][0];
    expect(data).toMatchObject({ title: "Lobolo", status: "DRAFT", extraDateOfId: "sab", eventDate: new Date("2099-09-20"), rsvpDeadlineDate: null, registryRevealDate: new Date("2099-09-20") });
    for (const key of ["planId", "publishedAt", "oldTerms"]) expect(data).not.toHaveProperty(key);
    expect((await add({ title: "Ontem", extraDate: true, eventDate: "2020-01-01" })).status).toBe(400);
    // A plain copy is another event.
    await add({ title: "Outro" });
    expect(prismaMock.invitation.create.mock.calls[1][0].data).not.toHaveProperty("extraDateOfId");
    // It starts on the free plan, which has no tables.
    expect((await add({ title: "Outro", includeTables: true })).status).toBe(403);
    expect((await add({ title: "Domingo", includeTables: true, extraDate: true, eventDate: "2099-10-11" })).status).toBe(200);
    vi.unstubAllEnvs();
  });

  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    mockSource({ userId: "someone-else" });
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the invitation doesn't exist", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("creates a DRAFT clone with a fresh slug and no guests/tables by default", async () => {
    mockSource({ title: "Casamento Sábado", slug: "casamento-sabado", status: "PUBLISHED", previewCode: "original" }, [makeGuest()], [{ id: "t1", name: "Mesa 1", capacity: 10, invitationId: "inv1" }]);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ id: "inv-clone", title: "Casamento Sábado (Cópia)", status: "DRAFT" }) as never);

    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "inv1" })));

    expect(res.status).toBe(200);
    const createCall = prismaMock.invitation.create.mock.calls[0][0] as unknown as { data: Record<string, unknown> };
    expect(createCall.data.status).toBe("DRAFT");
    expect(createCall.data.title).toBe("Casamento Sábado (Cópia)");
    expect(createCall.data.id).toBeUndefined();
    expect(createCall.data.slug).not.toBe("casamento-sabado");
    expect(createCall.data.previewCode).toMatch(/^[a-z]{8}$/);
    expect(createCall.data.previewCode).not.toBe("original");
    expect(prismaMock.guest.create).not.toHaveBeenCalled();
    expect(prismaMock.table.create).not.toHaveBeenCalled();
  });

  it("uses a custom title when provided", async () => {
    mockSource({ title: "Casamento Sábado" });
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ id: "inv-clone", title: "Domingo" }) as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { title: "Domingo" } }), makeParams({ id: "inv1" })));

    const createCall = prismaMock.invitation.create.mock.calls[0][0] as unknown as { data: Record<string, unknown> };
    expect(createCall.data.title).toBe("Domingo");
  });

  it("clones guests with a reset status when includeGuests is true", async () => {
    const guest = makeGuest({ name: "Ana Silva", phone: "841111111", secondPhone: "861111111", count: 3, status: "CONFIRMED", tableId: "t1" });
    mockSource({}, [guest], []);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ id: "inv-clone" }) as never);
    prismaMock.guest.create.mockResolvedValue({ id: "guest-clone" } as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { includeGuests: true } }), makeParams({ id: "inv1" })));

    expect(prismaMock.guest.create).toHaveBeenCalledWith({
      data: {
        name: "Ana Silva",
        slug: expect.stringMatching(/^ana-silva-[a-z]{8}$/),
        phone: "841111111",
        secondPhone: "861111111",
        count: 3,
        status: "PENDING",
        invitationId: "inv-clone",
        tableId: null,
        groupId: null,
      },
    });
  });

  it("clones guest groups with the guests and keeps each guest in its (new) group", async () => {
    const group = { id: "grp1", name: "Família da Noiva", invitationId: "inv1" };
    const guest = makeGuest({ groupId: "grp1" });
    mockSource({}, [guest], [], [group]);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ id: "inv-clone" }) as never);
    prismaMock.guestGroup.create.mockResolvedValue({ id: "grp-clone", name: "Família da Noiva", invitationId: "inv-clone" } as never);
    prismaMock.guest.create.mockResolvedValue({ id: "guest-clone" } as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { includeGuests: true } }), makeParams({ id: "inv1" })));

    expect(prismaMock.guestGroup.create).toHaveBeenCalledWith({ data: { name: "Família da Noiva", invitationId: "inv-clone" } });
    expect(prismaMock.guest.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ groupId: "grp-clone" }) })
    );
  });

  it("doesn't copy guest groups when guests aren't copied", async () => {
    mockSource({}, [], [], [{ id: "grp1", name: "Amigos", invitationId: "inv1" }]);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ id: "inv-clone" }) as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "inv1" })));

    expect(prismaMock.guestGroup.create).not.toHaveBeenCalled();
    const createCall = prismaMock.invitation.create.mock.calls[0][0] as unknown as { data: Record<string, unknown> };
    expect(createCall.data.guestGroups).toBeUndefined();
  });

  it("clones tables and reassigns cloned guests to the new table ids when both are included", async () => {
    const table = { id: "t1", name: "Mesa 1", capacity: 8, invitationId: "inv1" };
    const guest = makeGuest({ tableId: "t1" });
    mockSource({}, [guest], [table]);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ id: "inv-clone" }) as never);
    prismaMock.table.create.mockResolvedValue({ id: "t-clone", name: "Mesa 1", capacity: 8, invitationId: "inv-clone" } as never);
    prismaMock.guest.create.mockResolvedValue({ id: "guest-clone" } as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { includeGuests: true, includeTables: true } }), makeParams({ id: "inv1" })));

    expect(prismaMock.table.create).toHaveBeenCalledWith({ data: { name: "Mesa 1", capacity: 8, invitationId: "inv-clone" } });
    expect(prismaMock.guest.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ tableId: "t-clone" }) })
    );
  });

  it("returns 500 on a database error", async () => {
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(500);
    expect(logError).toHaveBeenCalledWith("Clone invitation", expect.any(Error));
  });
});

describe("POST /api/invitations/[id]/clone on the shared app, with plans", () => {
  const clone = (includeGuests: boolean) =>
    withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { includeGuests } }), makeParams({ id: "inv1" })));

  beforeEach(() => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    mockSource({ planId: "p1", extraGuests: 75, extraDateOfId: "main" }, [makeGuest({ count: 40 }), makeGuest({ count: 30 })]);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation());
  });
  afterEach(() => vi.unstubAllEnvs());

  it("doesn't copy the original's plan", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ plan: null } as never);
    expect((await clone(true)).status).toBe(200);
    const { data } = prismaMock.invitation.create.mock.calls[0][0];
    for (const key of ["planId", "planGrantedAt", "extraGuests", "extraDateOfId"]) expect(data).not.toHaveProperty(key);
  });

  it("refuses to copy more guests than the account's plan takes", async () => {
    const plan = { id: "p2", name: "Pequeno", eventType: null, invitationLimit: null, guestLimit: 50 };
    prismaMock.user.findUnique.mockResolvedValue({ plan } as never);
    prismaMock.plan.findUnique.mockResolvedValue(plan as never);
    prismaMock.invitation.count.mockResolvedValue(1);
    const res = await clone(true);
    expect(res.status).toBe(403);
    expect((await res.json()).error).toContain("somam 70");
    expect(prismaMock.invitation.create).not.toHaveBeenCalled();
    expect((await clone(false)).status).toBe(200);
  });
});
