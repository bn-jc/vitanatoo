import { beforeEach, describe, expect, it, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { changeHandle } from "./change-handle";

/** The customer's own row by id, and whoever has the wanted address. */
const accounts = (mine: { handle: string | null } | null, taken: { id: string } | null = null) =>
  prismaMock.user.findUnique.mockImplementation((async ({ where }: { where: { id?: string } }) => (where.id ? mine : taken)) as never);

describe("changeHandle", () => {
  beforeEach(() => {
    resetPrismaMock();
    prismaMock.$transaction.mockImplementation((async (run: (tx: typeof prismaMock) => unknown) => run(prismaMock)) as never);
    prismaMock.invitation.findMany.mockResolvedValue([{ id: "i1" }, { id: "i2" }] as never);
  });

  it("changes it on the account and its invitations, and remembers the old one for links already sent", async () => {
    accounts({ handle: "luisa" });
    expect(await changeHandle("u1", " Luisa-e-Ben ")).toEqual({ ok: true, handle: "luisa-e-ben", from: "luisa" });
    expect(prismaMock.user.update).toHaveBeenCalledWith({ where: { id: "u1" }, data: { handle: "luisa-e-ben" } });
    expect(prismaMock.invitation.updateMany).toHaveBeenCalledWith({ where: { userId: "u1" }, data: { ownerHandle: "luisa-e-ben" } });
    expect(prismaMock.invitationFormerHandle.deleteMany).toHaveBeenCalledWith({ where: { invitationId: { in: ["i1", "i2"] }, handle: "luisa-e-ben" } });
    expect(prismaMock.invitationFormerHandle.upsert.mock.calls.map(([q]) => q.create)).toEqual([{ invitationId: "i1", handle: "luisa" }, { invitationId: "i2", handle: "luisa" }]);
  });

  it("refuses one that's taken, reserved or malformed, and an unknown customer", async () => {
    accounts({ handle: "luisa" }, { id: "u2" });
    expect(await changeHandle("u1", "rui")).toMatchObject({ ok: false, status: 409 });
    expect(await changeHandle("u1", "admin")).toMatchObject({ ok: false, status: 400 });
    expect(await changeHandle("u1", "luísa e ben")).toMatchObject({ ok: false, status: 400 });
    accounts(null);
    expect(await changeHandle("nobody", "rui")).toMatchObject({ ok: false, status: 404 });
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("changes nothing when it's already theirs", async () => {
    accounts({ handle: "luisa" }, { id: "u1" });
    expect(await changeHandle("u1", "luisa")).toMatchObject({ ok: true });
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });
});
