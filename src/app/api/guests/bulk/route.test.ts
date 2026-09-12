import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => {
  resetPrismaMock();
  // $transaction is auto-mocked to a no-op by mockDeep; run the callback
  // against the same mocked client so tx.* calls hit our mocks too.
  prismaMock.$transaction.mockImplementation(
    ((cb: (tx: typeof prismaMock) => unknown) => cb(prismaMock)) as unknown as typeof prismaMock.$transaction
  );
  prismaMock.table.findMany.mockResolvedValue([]);
});

const guests = [{ name: "Ana", phone: "841234567", count: 2, tableName: "Mesa 1" }];

describe("POST /api/guests/bulk", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { invitationId: "inv1", guests } })));
    expect(res.status).toBe(401);
  });

  it("returns 400 when invitationId is missing", async () => {
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { guests } })));
    expect(res.status).toBe(400);
  });

  it("returns 400 when guests is missing/empty", async () => {
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { invitationId: "inv1", guests: [] } })));
    expect(res.status).toBe(400);
  });

  it("returns 401 when the invitation isn't owned by the session user", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { invitationId: "inv1", guests } })));
    expect(res.status).toBe(401);
  });

  it("returns 400 with the row number when a guest name is missing", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, tier: "tier3" }));
    prismaMock.guest.findMany.mockResolvedValue([]);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests: [{ name: "" }] },
    })));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("Linha 1");
  });

  it("returns 400 for an out-of-range count", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, tier: "tier3" }));
    prismaMock.guest.findMany.mockResolvedValue([]);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests: [{ name: "Ana", count: 50 }] },
    })));
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid phone", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, tier: "tier3" }));
    prismaMock.guest.findMany.mockResolvedValue([]);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests: [{ name: "Ana", phone: "123" }] },
    })));
    expect(res.status).toBe(400);
  });

  it("returns 403 when the import would exceed the tier's guest limit", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, tier: "tier1" }));
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "tier1_max_guests", value: "5" } as never);
    prismaMock.guest.findMany.mockResolvedValue([{ count: 4 } as never]);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests: [{ name: "Ana", count: 3 }] },
    })));
    expect(res.status).toBe(403);
  });

  it("creates a new table when the guest's table name doesn't match an existing one", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, tier: "tier3" }));
    prismaMock.guest.findMany.mockResolvedValue([]);
    prismaMock.table.findMany.mockResolvedValue([]);
    prismaMock.table.create.mockResolvedValue({ id: "t-new", invitationId: "inv1", name: "Mesa 1", capacity: 10 } as never);
    prismaMock.guest.create.mockResolvedValue({ id: "g1" } as never);

    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests },
    })));

    expect(res.status).toBe(200);
    expect(prismaMock.table.create).toHaveBeenCalledWith({ data: { invitationId: "inv1", name: "Mesa 1", capacity: 10 } });
    expect(prismaMock.guest.create).toHaveBeenCalledWith({
      data: { invitationId: "inv1", name: "Ana", phone: "841234567", count: 2, status: "PENDING", tableId: "t-new", message: null },
    });
  });

  it("reuses an existing table matched case-insensitively by name", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, tier: "tier3" }));
    prismaMock.guest.findMany.mockResolvedValue([]);
    prismaMock.table.findMany.mockResolvedValue([{ id: "t-existing", name: "MESA 1", invitationId: "inv1", capacity: 10 } as never]);
    prismaMock.guest.create.mockResolvedValue({ id: "g1" } as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests },
    })));

    expect(prismaMock.table.create).not.toHaveBeenCalled();
    expect(prismaMock.guest.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ tableId: "t-existing" }) })
    );
  });

  it("leaves tableId null when no table name is given", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, tier: "tier3" }));
    prismaMock.guest.findMany.mockResolvedValue([]);
    prismaMock.guest.create.mockResolvedValue({ id: "g1" } as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests: [{ name: "Ana" }] },
    })));

    expect(prismaMock.guest.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ tableId: null, phone: null }) })
    );
  });

  it("returns 500 and logs on an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { invitationId: "inv1", guests } })));
    expect(res.status).toBe(500);
  });
});
