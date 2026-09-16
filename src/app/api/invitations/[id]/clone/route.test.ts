import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { POST } from "./route";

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
function mockSource(overrides: Parameters<typeof makeInvitation>[0] = {}, guests: ReturnType<typeof makeGuest>[] = [], tables: Record<string, unknown>[] = []) {
  const invitation = { ...makeInvitation({ userId: sessionUser.id, ...overrides }), guests, tables };
  prismaMock.invitation.findUnique.mockImplementation(((args: { where?: { id?: string } }) =>
    Promise.resolve(args?.where?.id !== undefined ? invitation : null)
  ) as never);
  return invitation;
}

describe("POST /api/invitations/[id]/clone", () => {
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
    mockSource({ title: "Casamento Sábado", slug: "casamento-sabado", status: "PUBLISHED" }, [makeGuest()], [{ id: "t1", name: "Mesa 1", capacity: 10, invitationId: "inv1" }]);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ id: "inv-clone", title: "Casamento Sábado (Cópia)", status: "DRAFT" }) as never);

    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "inv1" })));

    expect(res.status).toBe(200);
    const createCall = prismaMock.invitation.create.mock.calls[0][0] as unknown as { data: Record<string, unknown> };
    expect(createCall.data.status).toBe("DRAFT");
    expect(createCall.data.title).toBe("Casamento Sábado (Cópia)");
    expect(createCall.data.id).toBeUndefined();
    expect(createCall.data.slug).not.toBe("casamento-sabado");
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

  it("clears registry claims on the clone", async () => {
    mockSource({ registryItems: JSON.stringify([{ id: "r1", name: "Toaster", claimed: true, claimedBy: "Secret" }]) });
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ id: "inv-clone" }) as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "inv1" })));

    const createCall = prismaMock.invitation.create.mock.calls[0][0] as unknown as { data: Record<string, unknown> };
    const items = JSON.parse(createCall.data.registryItems as string);
    expect(items[0].claimed).toBe(false);
    expect(items[0].claimedBy).toBeUndefined();
  });

  it("clones guests with a reset status when includeGuests is true", async () => {
    const guest = makeGuest({ name: "Ana Silva", phone: "841111111", count: 3, status: "CONFIRMED", tableId: "t1" });
    mockSource({}, [guest], []);
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ id: "inv-clone" }) as never);
    prismaMock.guest.create.mockResolvedValue({ id: "guest-clone" } as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { includeGuests: true } }), makeParams({ id: "inv1" })));

    expect(prismaMock.guest.create).toHaveBeenCalledWith({
      data: {
        name: "Ana Silva",
        slug: "ana-silva",
        phone: "841111111",
        count: 3,
        status: "PENDING",
        invitationId: "inv-clone",
        tableId: null,
      },
    });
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
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(500);
  });
});
