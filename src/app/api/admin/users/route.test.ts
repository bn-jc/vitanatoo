import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/r2", () => ({
  r2: { send: vi.fn().mockResolvedValue({ Contents: [] }) },
  R2_BUCKET: "test-bucket",
  getR2Key: vi.fn().mockReturnValue(null),
  deleteInvitationAssets: vi.fn().mockResolvedValue(undefined),
}));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeUser, makeInvitation } from "@/test/fixtures";
import { deleteInvitationAssets } from "@/lib/r2";
import { GET, POST } from "./route";

const adminSession = { user: { id: "a1", phone: "840000000", name: "Admin", role: "ADMIN" } };
const accountingSession = { user: { id: "acc1", phone: "840000001", name: "Accountant", role: "ACCOUNTING" } };
const userSession = { user: { id: "u1", phone: "841234567", name: "Ana", role: "USER" } };

function stubGlobalCounts() {
  prismaMock.user.count.mockResolvedValue(10);
  prismaMock.invitation.count.mockResolvedValue(20);
  prismaMock.guest.count.mockResolvedValue(100);
  prismaMock.payment.count.mockResolvedValue(2);
}

beforeEach(() => {
  resetPrismaMock();
  vi.mocked(deleteInvitationAssets).mockClear();
  prismaMock.invitation.findMany.mockResolvedValue([]); // no expired invitations by default
  stubGlobalCounts();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/admin/users", () => {
  it("returns 403 with no session", async () => {
    const res = await withSession(null, () => GET());
    expect(res.status).toBe(403);
  });

  it("returns 403 for a plain USER role", async () => {
    const res = await withSession(userSession, () => GET());
    expect(res.status).toBe(403);
  });

  it("cleans up invitations whose event date is more than 30 days in the past", async () => {
    const expired = makeInvitation({ id: "expired1" });
    prismaMock.invitation.findMany.mockResolvedValue([expired]);
    prismaMock.invitation.delete.mockResolvedValue(expired);
    prismaMock.user.findMany.mockResolvedValue([]);

    await withSession(adminSession, () => GET());

    expect(deleteInvitationAssets).toHaveBeenCalledWith(expired);
    expect(prismaMock.invitation.delete).toHaveBeenCalledWith({ where: { id: "expired1" } });
  });

  it("continues even if cleaning up one expired invitation fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.findMany.mockResolvedValue([makeInvitation({ id: "expired1" })]);
    prismaMock.invitation.delete.mockRejectedValue(new Error("fk constraint"));
    prismaMock.user.findMany.mockResolvedValue([]);

    const res = await withSession(adminSession, () => GET());
    expect(res.status).toBe(200);
  });

  it("returns an empty users array for ACCOUNTING (no full user list access)", async () => {
    const res = await withSession(accountingSession, () => GET());
    const json = await res.json();
    expect(json.users).toEqual([]);
    expect(prismaMock.user.findMany).not.toHaveBeenCalled();
  });

  it("returns the full user list with computed spaceUsed for ADMIN", async () => {
    prismaMock.user.findMany.mockResolvedValue([
      { ...makeUser(), invitations: [], _count: { invitations: 0 } } as never,
    ]);
    const res = await withSession(adminSession, () => GET());
    const json = await res.json();
    expect(json.users).toHaveLength(1);
    expect(json.users[0].spaceUsed).toBe(0);
  });

  it("returns global platform stats", async () => {
    prismaMock.user.findMany.mockResolvedValue([]);
    const res = await withSession(adminSession, () => GET());
    const json = await res.json();
    expect(json.stats).toEqual({
      totalUsers: 10, totalInvitations: 20, totalGuests: 100, confirmedGuests: 100, totalSpaceUsed: 0, pendingPaymentsCount: 2,
    });
  });

  it("returns 500 and logs on an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.findMany.mockRejectedValue(new Error("db down"));
    const res = await withSession(adminSession, () => GET());
    expect(res.status).toBe(500);
  });
});

describe("POST /api/admin/users", () => {
  const body = { name: "New Admin", phone: "841234567", password: "password123" };

  it("returns 403 for a non-ADMIN session (ACCOUNTING included)", async () => {
    const res = await withSession(accountingSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(403);
  });

  it("returns 400 when required fields are missing", async () => {
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { name: "x" } })));
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid phone", async () => {
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, phone: "123" } })));
    expect(res.status).toBe(400);
  });

  it("returns 400 when the phone is already registered", async () => {
    prismaMock.user.findUnique.mockResolvedValue(makeUser());
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(400);
  });

  it("defaults role to ADMIN unless ACCOUNTING is explicitly requested", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({ id: "new1", name: "New Admin", phone: "841234567", role: "ADMIN" } as never);
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(201);
    expect(prismaMock.user.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ role: "ADMIN" }) }));
  });

  it("creates an ACCOUNTING user when explicitly requested", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({ id: "new1", role: "ACCOUNTING" } as never);
    await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, role: "ACCOUNTING" } })));
    expect(prismaMock.user.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ role: "ACCOUNTING" }) }));
  });

  it("returns 500 and logs on an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.user.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession(adminSession, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(500);
  });
});
