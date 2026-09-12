import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/email", () => ({ notifyAdmins: vi.fn().mockResolvedValue(undefined) }));

import { withSession, makeRequest, uniqueIp } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { GET, POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => resetPrismaMock());

describe("GET /api/payments", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => GET(makeRequest("http://localhost/api/payments?invitationId=inv1")));
    expect(res.status).toBe(401);
  });

  it("returns 400 when invitationId is missing", async () => {
    const res = await withSession({ user: sessionUser }, () => GET(makeRequest("http://localhost/api/payments")));
    expect(res.status).toBe(400);
  });

  it("returns 401 when the invitation isn't owned by the session user", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => GET(makeRequest("http://localhost/api/payments?invitationId=inv1")));
    expect(res.status).toBe(401);
  });

  it("returns the payment for the owner", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    prismaMock.payment.findUnique.mockResolvedValue({ id: "p1", status: "PENDING" } as never);
    const res = await withSession({ user: sessionUser }, () => GET(makeRequest("http://localhost/api/payments?invitationId=inv1")));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ id: "p1", status: "PENDING" });
  });

  it("returns 500 on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => GET(makeRequest("http://localhost/api/payments?invitationId=inv1")));
    expect(res.status).toBe(500);
  });
});

describe("POST /api/payments", () => {
  const validBody = { invitationId: "inv1", tier: "tier1", method: "mpesa", payerPhone: "841234567", transactionRef: "ABC123" };

  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } })));
    expect(res.status).toBe(401);
  });

  it("returns 400 when required fields are missing", async () => {
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { invitationId: "inv1" }, headers: { "x-forwarded-for": uniqueIp() } })));
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid tier", async () => {
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...validBody, tier: "tier9" }, headers: { "x-forwarded-for": uniqueIp() } })));
    expect(res.status).toBe(400);
  });

  it("returns 400 for an invalid payment method", async () => {
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...validBody, method: "paypal" }, headers: { "x-forwarded-for": uniqueIp() } })));
    expect(res.status).toBe(400);
  });

  it("returns 400 for a too-short transaction reference", async () => {
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...validBody, transactionRef: "AB" }, headers: { "x-forwarded-for": uniqueIp() } })));
    expect(res.status).toBe(400);
  });

  it("returns 401 when the invitation isn't owned by the session user", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } })));
    expect(res.status).toBe(401);
  });

  it("returns 400 when the invitation is already paid", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, isPaid: true }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } })));
    expect(res.status).toBe(400);
  });

  it("returns 400 when a pending payment already exists for this invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, isPaid: false }));
    prismaMock.payment.findUnique.mockResolvedValue({ status: "PENDING" } as never);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } })));
    expect(res.status).toBe(400);
  });

  it("returns 400 when the transaction reference was already used on another invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, isPaid: false }));
    prismaMock.payment.findUnique.mockResolvedValue(null);
    prismaMock.payment.findFirst.mockResolvedValue({ id: "other-payment" } as never);
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } })));
    expect(res.status).toBe(400);
  });

  it("creates a new payment (uppercased ref) and returns 201 when none exists yet", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, isPaid: false }));
    prismaMock.payment.findUnique.mockResolvedValue(null);
    prismaMock.payment.findFirst.mockResolvedValue(null);
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "price_tier1", value: "50000" } as never);
    prismaMock.payment.create.mockResolvedValue({ id: "p1" } as never);

    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...validBody, transactionRef: "abc123" }, headers: { "x-forwarded-for": uniqueIp() } })));

    expect(res.status).toBe(201);
    expect(prismaMock.payment.create).toHaveBeenCalledWith({
      data: { userId: sessionUser.id, invitationId: "inv1", tier: "tier1", amount: 50000, method: "mpesa", payerPhone: "841234567", transactionRef: "ABC123" },
    });
  });

  it("resubmits (updates) an existing rejected payment, resetting status and adminNote", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, isPaid: false }));
    prismaMock.payment.findUnique.mockResolvedValue({ status: "REJECTED" } as never);
    prismaMock.payment.findFirst.mockResolvedValue(null);
    prismaMock.platformConfig.findUnique.mockResolvedValue(null); // falls back to default price
    prismaMock.payment.update.mockResolvedValue({ id: "p1" } as never);

    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } })));

    expect(res.status).toBe(201);
    expect(prismaMock.payment.update).toHaveBeenCalledWith({
      where: { invitationId: "inv1" },
      data: { tier: "tier1", amount: 50000, method: "mpesa", payerPhone: "841234567", transactionRef: "ABC123", status: "PENDING", adminNote: null },
    });
  });

  it("returns 429 after exceeding the rate limit (5 requests/window per ip)", async () => {
    const ip = uniqueIp();
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, isPaid: false }));
    prismaMock.payment.findUnique.mockResolvedValue(null);
    prismaMock.payment.findFirst.mockResolvedValue(null);
    prismaMock.payment.create.mockResolvedValue({ id: "p1" } as never);
    for (let i = 0; i < 5; i++) {
      await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": ip } })));
    }
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": ip } })));
    expect(res.status).toBe(429);
  });

  it("returns 500 and logs on an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: validBody, headers: { "x-forwarded-for": uniqueIp() } })));
    expect(res.status).toBe(500);
  });
});
