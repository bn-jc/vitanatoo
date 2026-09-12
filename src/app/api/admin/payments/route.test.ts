import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession } from "@/test/apiTestUtils";
import { GET } from "./route";

beforeEach(() => resetPrismaMock());

describe("GET /api/admin/payments", () => {
  it("returns 403 with no session", async () => {
    const res = await withSession(null, () => GET());
    expect(res.status).toBe(403);
  });

  it("returns 403 for a plain USER role", async () => {
    const res = await withSession({ user: { id: "u1", phone: "841234567", name: "Ana", role: "USER" } }, () => GET());
    expect(res.status).toBe(403);
  });

  it("allows ADMIN", async () => {
    prismaMock.payment.findMany.mockResolvedValue([]);
    const res = await withSession({ user: { id: "a1", phone: "840000000", name: "Admin", role: "ADMIN" } }, () => GET());
    expect(res.status).toBe(200);
  });

  it("allows ACCOUNTING", async () => {
    prismaMock.payment.findMany.mockResolvedValue([]);
    const res = await withSession({ user: { id: "a1", phone: "840000000", name: "Accountant", role: "ACCOUNTING" } }, () => GET());
    expect(res.status).toBe(200);
  });

  it("lists payments newest first with user/invitation details included", async () => {
    prismaMock.payment.findMany.mockResolvedValue([{ id: "p1" }] as never);
    await withSession({ user: { id: "a1", phone: "840000000", name: "Admin", role: "ADMIN" } }, () => GET());
    expect(prismaMock.payment.findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, phone: true } },
        invitation: { select: { id: true, brideName: true, groomName: true, title: true } },
      },
    });
  });

  it("returns 500 on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.payment.findMany.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: { id: "a1", phone: "840000000", name: "Admin", role: "ADMIN" } }, () => GET());
    expect(res.status).toBe(500);
  });
});
