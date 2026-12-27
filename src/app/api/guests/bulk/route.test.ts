import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { POST } from "./route";
import { logError } from "@/lib/logger";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => {
  resetPrismaMock();
  // $transaction is auto-mocked to a no-op by mockDeep; run the callback
  // against the same mocked client so tx.* calls hit our mocks too.
  prismaMock.$transaction.mockImplementation(
    ((cb: (tx: typeof prismaMock) => unknown) => cb(prismaMock)) as unknown as typeof prismaMock.$transaction
  );
  prismaMock.table.findMany.mockResolvedValue([]);
  prismaMock.guest.findMany.mockResolvedValue([]);
  // No pre-existing slug collisions unless a test says otherwise.
  prismaMock.guest.findUnique.mockResolvedValue(null);
  prismaMock.guestGroup.findMany.mockResolvedValue([]);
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
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests: [{ name: "" }] },
    })));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("Linha 1");
  });

  it("returns 400 for an out-of-range count", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests: [{ name: "Ana", count: 50 }] },
    })));
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid phone", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests: [{ name: "Ana", phone: "123" }] },
    })));
    expect(res.status).toBe(400);
  });

  it("generates a unique slug per imported guest, avoiding collisions within the same batch", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.create.mockResolvedValue({ id: "g1" } as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST",
      body: { invitationId: "inv1", guests: [{ name: "Ana Silva" }, { name: "Ana Silva" }] },
    })));

    const calls = prismaMock.guest.create.mock.calls;
    expect(calls[0][0].data.slug).toMatch(/^ana-silva-[a-z]{8}$/);
    expect(calls[1][0].data.slug).toMatch(/^ana-silva-[a-z]{8}$/);
    expect(calls[1][0].data.slug).not.toBe(calls[0][0].data.slug);
  });

  it("creates a new table when the guest's table name doesn't match an existing one", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.table.findMany.mockResolvedValue([]);
    prismaMock.table.create.mockResolvedValue({ id: "t-new", invitationId: "inv1", name: "Mesa 1", capacity: 10 } as never);
    prismaMock.guest.create.mockResolvedValue({ id: "g1" } as never);

    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests },
    })));

    expect(res.status).toBe(200);
    expect(prismaMock.table.create).toHaveBeenCalledWith({ data: { invitationId: "inv1", name: "Mesa 1", capacity: 10 } });
    expect(prismaMock.guest.create).toHaveBeenCalledWith({
      data: { invitationId: "inv1", name: "Ana", slug: expect.stringMatching(/^ana-[a-z]{8}$/), phone: "841234567", secondPhone: null, count: 2, status: "PENDING", tableId: "t-new", message: null, attendingCount: null, companionNames: null },
    });
  });

  it("saves \"Telefone 2\", and leaves the stored one alone when the file has no such column", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.table.findMany.mockResolvedValue([]);
    prismaMock.guest.findMany.mockResolvedValue([makeGuest({ id: "g1", phone: "841234567", secondPhone: "861234567" })]);
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    const post = (row: object) => withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests: [{ id: "g1", name: "Ana", phone: "841234567", count: 2, ...row }] },
    })));

    await post({});
    expect(prismaMock.guest.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ phone: "841234567", secondPhone: "861234567" }) }));
    await post({ secondPhone: "87 765 4321" });
    expect(prismaMock.guest.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ secondPhone: "877654321" }) }));
    await post({ secondPhone: "" });
    expect(prismaMock.guest.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ secondPhone: null }) }));
    expect((await post({ secondPhone: "123" })).status).toBe(400);
  });

  it("reuses an existing table matched case-insensitively by name", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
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
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.create.mockResolvedValue({ id: "g1" } as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST", body: { invitationId: "inv1", guests: [{ name: "Ana" }] },
    })));

    expect(prismaMock.guest.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ tableId: null, phone: null }) })
    );
  });

  it("updates an existing guest matched by ID instead of creating a new one", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findMany.mockResolvedValue([
      { id: "g1", invitationId: "inv1", name: "Ana Old", status: "CONFIRMED" } as never,
    ]);
    prismaMock.guest.update.mockResolvedValue({ id: "g1", name: "Ana Silva" } as never);

    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST",
      body: { invitationId: "inv1", guests: [{ id: "g1", name: "Ana Silva", count: 2 }] },
    })));

    expect(res.status).toBe(200);
    expect(prismaMock.guest.create).not.toHaveBeenCalled();
    expect(prismaMock.guest.update).toHaveBeenCalledWith({
      where: { id: "g1" },
      data: { name: "Ana Silva", phone: null, secondPhone: null, count: 2, status: "CONFIRMED", tableId: null, message: null },
    });
    const json = await res.json();
    expect(json.updatedGuests).toEqual([{ id: "g1", name: "Ana Silva" }]);
    expect(json.createdGuests).toEqual([]);
  });

  it("makes 'quantos vêm' everyone again when a re-import shrinks the party to it", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findMany.mockResolvedValue([
      { id: "g1", invitationId: "inv1", name: "Ana", status: "CONFIRMED", count: 4, attendingCount: 3 } as never,
      { id: "g2", invitationId: "inv1", name: "Rui", status: "CONFIRMED", count: 4, attendingCount: 2 } as never,
    ]);
    prismaMock.guest.update.mockResolvedValue({ id: "g1" } as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST",
      body: { invitationId: "inv1", guests: [{ id: "g1", name: "Ana", count: 2 }, { id: "g2", name: "Rui", count: 3 }] },
    })));

    // Ana: 3 coming of a party now 2, so everyone. Rui: 2 of 3 still means fewer.
    expect(prismaMock.guest.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "g1" }, data: expect.objectContaining({ count: 2, attendingCount: null }) }));
    expect(prismaMock.guest.update.mock.calls[1][0].data).not.toHaveProperty("attendingCount");
  });

  it("saves 'Vêm' and 'Acompanhantes' from the file, on new and existing guests", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findMany.mockResolvedValue([{ id: "g1", invitationId: "inv1", name: "Ana", status: "CONFIRMED", count: 4, attendingCount: null } as never]);
    prismaMock.guest.update.mockResolvedValue({ id: "g1" } as never);
    prismaMock.guest.create.mockResolvedValue({ id: "g2" } as never);

    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST",
      body: { invitationId: "inv1", guests: [
        { id: "g1", name: "Ana", count: 4, attendingCount: 3, companionNames: ["Rui", "Sara"] },
        { name: "Bia", count: 2, attendingCount: null, companionNames: [] },
      ] },
    })));

    expect(res.status).toBe(200);
    expect(prismaMock.guest.update.mock.calls[0][0].data).toMatchObject({ attendingCount: 3, companionNames: JSON.stringify(["Rui", "Sara"]) });
    expect(prismaMock.guest.create.mock.calls[0][0].data).toMatchObject({ attendingCount: null, companionNames: null });
  });

  it("refuses more names than people coming", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findMany.mockResolvedValue([]);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST",
      body: { invitationId: "inv1", guests: [{ name: "Ana", count: 3, attendingCount: 2, companionNames: ["Rui", "Sara"] }] },
    })));
    expect(res.status).toBe(400);
    expect(prismaMock.guest.create).not.toHaveBeenCalled();
  });

  it("rejects a row whose ID doesn't belong to this invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findMany.mockResolvedValue([]);

    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST",
      body: { invitationId: "inv1", guests: [{ id: "someone-elses-guest", name: "Ana" }] },
    })));

    expect(res.status).toBe(400);
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("clears a guest's table when the update row's table cell is blank", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findMany.mockResolvedValue([
      { id: "g1", invitationId: "inv1", name: "Ana", status: "PENDING", tableId: "t-old" } as never,
    ]);
    prismaMock.guest.update.mockResolvedValue({ id: "g1" } as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST",
      body: { invitationId: "inv1", guests: [{ id: "g1", name: "Ana", tableName: "" }] },
    })));

    expect(prismaMock.guest.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ tableId: null }) })
    );
  });

  it("leaves an existing guest's status untouched when the update row's status cell is blank", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findMany.mockResolvedValue([
      { id: "g1", invitationId: "inv1", name: "Ana", status: "CONFIRMED" } as never,
    ]);
    prismaMock.guest.update.mockResolvedValue({ id: "g1" } as never);

    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST",
      body: { invitationId: "inv1", guests: [{ id: "g1", name: "Ana" }] },
    })));

    expect(prismaMock.guest.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "CONFIRMED" }) })
    );
  });

  it("returns 400 for an invalid status on an update row", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.guest.findMany.mockResolvedValue([
      { id: "g1", invitationId: "inv1", name: "Ana", status: "PENDING" } as never,
    ]);

    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
      method: "POST",
      body: { invitationId: "inv1", guests: [{ id: "g1", name: "Ana", status: "Talvez" }] },
    })));

    expect(res.status).toBe(400);
  });

  describe("Grupo column", () => {
    const post = (rows: Record<string, unknown>[]) =>
      withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", {
        method: "POST", body: { invitationId: "inv1", guests: rows },
      })));

    beforeEach(() => {
      prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
      prismaMock.guest.create.mockResolvedValue({ id: "g1" } as never);
    });

    it("puts the guest in an existing group, matched ignoring case", async () => {
      prismaMock.guestGroup.findMany.mockResolvedValue([{ id: "grp1", name: "Amigos", invitationId: "inv1" } as never]);
      const res = await post([{ name: "Ana", groupName: "amigos" }]);
      expect(res.status).toBe(200);
      expect(prismaMock.guestGroup.create).not.toHaveBeenCalled();
      expect(prismaMock.guest.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ groupId: "grp1" }) }));
      expect((await res.json()).updatedGroups).toEqual([{ id: "grp1", name: "Amigos", invitationId: "inv1" }]);
    });

    it("creates a group the file names that doesn't exist yet, once for the whole batch", async () => {
      prismaMock.guestGroup.create.mockResolvedValue({ id: "grp-new", name: "Amigos", invitationId: "inv1" } as never);
      await post([{ name: "Ana", groupName: "Amigos" }, { name: "Rui", groupName: "AMIGOS" }]);
      expect(prismaMock.guestGroup.create).toHaveBeenCalledTimes(1);
      expect(prismaMock.guestGroup.create).toHaveBeenCalledWith({ data: { invitationId: "inv1", name: "Amigos" } });
      expect(prismaMock.guest.create).toHaveBeenCalledTimes(2);
      for (const call of prismaMock.guest.create.mock.calls) {
        expect(call[0].data).toMatchObject({ groupId: "grp-new" });
      }
    });

    it("clears an existing guest's group when the update row's Grupo cell is blank", async () => {
      prismaMock.guest.findMany.mockResolvedValue([{ id: "g1", invitationId: "inv1", status: "PENDING", groupId: "grp1" } as never]);
      prismaMock.guest.update.mockResolvedValue({ id: "g1" } as never);
      await post([{ id: "g1", name: "Ana", groupName: "" }]);
      expect(prismaMock.guest.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ groupId: null }) }));
    });

    it("leaves groups alone, and doesn't look them up, when the file has no Grupo column", async () => {
      prismaMock.guest.findMany.mockResolvedValue([{ id: "g1", invitationId: "inv1", status: "PENDING", groupId: "grp1" } as never]);
      prismaMock.guest.update.mockResolvedValue({ id: "g1" } as never);
      const res = await post([{ id: "g1", name: "Ana" }, { name: "Rui" }]);
      expect(prismaMock.guestGroup.findMany).not.toHaveBeenCalled();
      expect(prismaMock.guest.update.mock.calls[0][0].data).not.toHaveProperty("groupId");
      expect(prismaMock.guest.create.mock.calls[0][0].data).not.toHaveProperty("groupId");
      expect(await res.json()).not.toHaveProperty("updatedGroups");
    });

    it("returns 400 for a group name that's too long", async () => {
      const res = await post([{ name: "Ana", groupName: "x".repeat(61) }]);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toContain("Linha 1 (Ana)");
    });
  });

  it("returns 500 and logs on an unexpected error", async () => {
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { invitationId: "inv1", guests } })));
    expect(res.status).toBe(500);
    expect(logError).toHaveBeenCalledWith("Bulk guest import", expect.any(Error));
  });
});
