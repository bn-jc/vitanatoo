import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/r2", () => ({ deleteInvitationAssets: vi.fn().mockResolvedValue(undefined) }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { deleteInvitationAssets } from "@/lib/r2";
import { PATCH, DELETE } from "./route";

const adminSession = { user: { id: "a1", phone: "840000000", name: "Admin", role: "ADMIN" } };
const userSession = { user: { id: "u1", phone: "841234567", name: "Ana", role: "USER" } };

beforeEach(() => {
  resetPrismaMock();
  vi.mocked(deleteInvitationAssets).mockClear();
});

describe("PATCH /api/admin/users/[id]", () => {
  it("returns 403 for a non-admin session", async () => {
    const res = await withSession(userSession, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { role: "ACCOUNTING" } }), makeParams({ id: "target1" })));
    expect(res.status).toBe(403);
  });

  it("returns 404 when the target user doesn't exist", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    const res = await withSession(adminSession, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { role: "ACCOUNTING" } }), makeParams({ id: "target1" })));
    expect(res.status).toBe(404);
  });

  it("returns 400 for an invalid role value", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ role: "USER" } as never);
    const res = await withSession(adminSession, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { role: "SUPERUSER" } }), makeParams({ id: "target1" })));
    expect(res.status).toBe(400);
  });

  it("blocks promoting a plain USER directly to ADMIN", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ role: "USER" } as never);
    const res = await withSession(adminSession, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { role: "ADMIN" } }), makeParams({ id: "target1" })));
    expect(res.status).toBe(400);
  });

  it("blocks an admin from demoting their own account", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ role: "ADMIN" } as never);
    const res = await withSession(adminSession, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { role: "USER" } }), makeParams({ id: adminSession.user.id })));
    expect(res.status).toBe(400);
  });

  it("returns 400 for a too-short password", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ role: "USER" } as never);
    const res = await withSession(adminSession, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { password: "123" } }), makeParams({ id: "target1" })));
    expect(res.status).toBe(400);
  });

  it("returns 400 when no updatable field is provided", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ role: "USER" } as never);
    const res = await withSession(adminSession, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: {} }), makeParams({ id: "target1" })));
    expect(res.status).toBe(400);
  });

  it("promotes an ACCOUNTING user to ADMIN", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ role: "ACCOUNTING" } as never);
    prismaMock.user.update.mockResolvedValue({ id: "target1", role: "ADMIN" } as never);
    const res = await withSession(adminSession, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { role: "ADMIN" } }), makeParams({ id: "target1" })));
    expect(res.status).toBe(200);
  });

  it("hashes and updates the password when provided", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ role: "USER" } as never);
    prismaMock.user.update.mockResolvedValue({ id: "target1" } as never);
    await withSession(adminSession, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { password: "newpassword" } }), makeParams({ id: "target1" })));
    const updateCall = prismaMock.user.update.mock.calls[0][0];
    expect(updateCall.data.password).not.toBe("newpassword");
    expect(typeof updateCall.data.password).toBe("string");
  });

  it("returns 500 and logs on an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.user.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession(adminSession, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { role: "ADMIN" } }), makeParams({ id: "target1" })));
    expect(res.status).toBe(500);
  });
});

describe("DELETE /api/admin/users/[id]", () => {
  it("returns 403 for a non-admin session", async () => {
    const res = await withSession(userSession, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "target1" })));
    expect(res.status).toBe(403);
  });

  it("blocks an admin from deleting their own account", async () => {
    const res = await withSession(adminSession, () => DELETE(new Request("http://localhost/x"), makeParams({ id: adminSession.user.id })));
    expect(res.status).toBe(400);
  });

  it("cleans up all of the user's invitation assets before deleting the user", async () => {
    const invs = [{ id: "inv1" }, { id: "inv2" }];
    prismaMock.invitation.findMany.mockResolvedValue(invs as never);
    prismaMock.user.delete.mockResolvedValue({} as never);
    const res = await withSession(adminSession, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "target1" })));
    expect(res.status).toBe(200);
    expect(deleteInvitationAssets).toHaveBeenCalledTimes(2);
    expect(prismaMock.user.delete).toHaveBeenCalledWith({ where: { id: "target1" } });
  });

  it("returns 500 with the error message on a database error", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([]);
    prismaMock.user.delete.mockRejectedValue(new Error("constraint violation"));
    const res = await withSession(adminSession, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "target1" })));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe("constraint violation");
  });
});
