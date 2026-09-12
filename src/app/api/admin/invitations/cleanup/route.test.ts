import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/r2", () => ({ deleteInvitationAssets: vi.fn().mockResolvedValue(undefined) }));

import { withSession } from "@/test/apiTestUtils";
import { deleteInvitationAssets } from "@/lib/r2";
import { GET, POST } from "./route";

const adminSession = { user: { id: "a1", phone: "840000000", name: "Admin", role: "ADMIN" } };
const userSession = { user: { id: "u1", phone: "841234567", name: "Ana", role: "USER" } };

beforeEach(() => {
  resetPrismaMock();
  vi.mocked(deleteInvitationAssets).mockClear();
});

describe("GET /api/admin/invitations/cleanup", () => {
  it("returns 403 for a non-admin session", async () => {
    const res = await withSession(userSession, () => GET());
    expect(res.status).toBe(403);
  });

  it("returns the count of expired invitations", async () => {
    prismaMock.invitation.count.mockResolvedValue(3);
    const res = await withSession(adminSession, () => GET());
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ success: true, count: 3 });
  });

  it("returns 500 with the error message on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.count.mockRejectedValue(new Error("db down"));
    const res = await withSession(adminSession, () => GET());
    expect(res.status).toBe(500);
  });
});

describe("POST /api/admin/invitations/cleanup", () => {
  it("returns 403 for a non-admin session", async () => {
    const res = await withSession(userSession, () => POST());
    expect(res.status).toBe(403);
  });

  it("deletes each expired invitation's assets and record, returning the cleaned count", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([{ id: "inv1" }, { id: "inv2" }] as never);
    prismaMock.invitation.delete.mockResolvedValue({} as never);
    const res = await withSession(adminSession, () => POST());
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ success: true, cleanedCount: 2 });
    expect(deleteInvitationAssets).toHaveBeenCalledTimes(2);
    expect(prismaMock.invitation.delete).toHaveBeenCalledTimes(2);
  });

  it("still deletes the db record even if asset cleanup fails for one invitation", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(deleteInvitationAssets).mockRejectedValueOnce(new Error("R2 down"));
    prismaMock.invitation.findMany.mockResolvedValue([{ id: "inv1" }] as never);
    prismaMock.invitation.delete.mockResolvedValue({} as never);
    const res = await withSession(adminSession, () => POST());
    const json = await res.json();
    expect(json.cleanedCount).toBe(1);
  });

  it("returns 0 when there are no expired invitations", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([]);
    const res = await withSession(adminSession, () => POST());
    await expect(res.json()).resolves.toEqual({ success: true, cleanedCount: 0 });
  });

  it("returns 500 with the error message on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.findMany.mockRejectedValue(new Error("db down"));
    const res = await withSession(adminSession, () => POST());
    expect(res.status).toBe(500);
  });
});
