import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { PUT } from "./route";

const adminSession = { user: { id: "a1", phone: "840000000", name: "Admin", role: "ADMIN" } };

beforeEach(() => resetPrismaMock());

describe("PUT /api/admin/payments/[id]", () => {
  it("returns 403 with no session", async () => {
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "p1" })));
    expect(res.status).toBe(403);
  });

  it("returns 403 for a plain USER role", async () => {
    const res = await withSession({ user: { id: "u1", phone: "841234567", name: "Ana", role: "USER" } }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "p1" })));
    expect(res.status).toBe(403);
  });

  it("returns 400 for an invalid status", async () => {
    const res = await withSession(adminSession, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "MAYBE" } }), makeParams({ id: "p1" })));
    expect(res.status).toBe(400);
  });

  it("returns 404 when the payment doesn't exist", async () => {
    prismaMock.payment.findUnique.mockResolvedValue(null);
    const res = await withSession(adminSession, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "p1" })));
    expect(res.status).toBe(404);
  });

  it("activates the invitation (isPaid, paidAt, tier, PUBLISHED) when confirming", async () => {
    prismaMock.payment.findUnique.mockResolvedValue({ id: "p1", invitationId: "inv1", tier: "tier2" } as never);
    prismaMock.payment.update.mockResolvedValue({ id: "p1", status: "CONFIRMED" } as never);
    prismaMock.invitation.update.mockResolvedValue({} as never);

    const res = await withSession(adminSession, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "p1" })));

    expect(res.status).toBe(200);
    expect(prismaMock.invitation.update).toHaveBeenCalledWith({
      where: { id: "inv1" },
      data: { isPaid: true, paidAt: expect.any(Date), tier: "tier2", status: "PUBLISHED" },
    });
  });

  it("does not touch the invitation when rejecting", async () => {
    prismaMock.payment.findUnique.mockResolvedValue({ id: "p1", invitationId: "inv1", tier: "tier2" } as never);
    prismaMock.payment.update.mockResolvedValue({ id: "p1", status: "REJECTED" } as never);

    const res = await withSession(adminSession, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "REJECTED", adminNote: "Invalid ref" } }), makeParams({ id: "p1" })));

    expect(res.status).toBe(200);
    expect(prismaMock.invitation.update).not.toHaveBeenCalled();
    expect(prismaMock.payment.update).toHaveBeenCalledWith({ where: { id: "p1" }, data: { status: "REJECTED", adminNote: "Invalid ref" } });
  });

  it("stores adminNote as null when not provided", async () => {
    prismaMock.payment.findUnique.mockResolvedValue({ id: "p1", invitationId: "inv1", tier: "tier1" } as never);
    prismaMock.payment.update.mockResolvedValue({} as never);
    await withSession(adminSession, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "REJECTED" } }), makeParams({ id: "p1" })));
    expect(prismaMock.payment.update).toHaveBeenCalledWith({ where: { id: "p1" }, data: { status: "REJECTED", adminNote: null } });
  });

  it("returns 500 and logs on an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.payment.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession(adminSession, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "p1" })));
    expect(res.status).toBe(500);
  });
});
