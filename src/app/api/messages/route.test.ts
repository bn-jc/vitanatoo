import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { GET, POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => {
  resetPrismaMock();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/messages", () => {
  it("returns 400 when invitationId is missing", async () => {
    const res = await withSession(null, () => GET(new Request("http://localhost/x")));
    expect(res.status).toBe(400);
  });

  it("returns 404 when the invitation doesn't exist", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    const res = await withSession(null, () => GET(new Request("http://localhost/x?invitationId=inv1")));
    expect(res.status).toBe(404);
  });

  it("returns 401 for a non-owner request against a non-published invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ status: "DRAFT", userId: "someone-else" }));
    const res = await withSession(null, () => GET(new Request("http://localhost/x?invitationId=inv1")));
    expect(res.status).toBe(401);
  });

  it("returns only approved messages for a public (non-owner) request on a published invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ status: "PUBLISHED", userId: "someone-else" }));
    prismaMock.message.findMany.mockResolvedValue([]);
    const res = await withSession(null, () => GET(new Request("http://localhost/x?invitationId=inv1")));
    expect(res.status).toBe(200);
    expect(prismaMock.message.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { invitationId: "inv1", approved: true } })
    );
  });

  it("allows the public demo invitation regardless of its status", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ id: "demo-vitana-premium", status: "DRAFT", userId: "someone-else" }));
    prismaMock.message.findMany.mockResolvedValue([]);
    const res = await withSession(null, () => GET(new Request("http://localhost/x?invitationId=demo-vitana-premium")));
    expect(res.status).toBe(200);
  });

  it("returns both approved and pending messages for the owner", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ status: "DRAFT", userId: sessionUser.id }));
    prismaMock.message.findMany.mockResolvedValue([]);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x?invitationId=inv1")));
    expect(res.status).toBe(200);
    expect(prismaMock.message.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { invitationId: "inv1" } })
    );
  });

  it("returns 500 on a database error", async () => {
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession(null, () => GET(new Request("http://localhost/x?invitationId=inv1")));
    expect(res.status).toBe(500);
  });
});

describe("POST /api/messages", () => {
  const body = { invitationId: "inv1", author: "Bruno", content: "Parabéns aos noivos!" };

  it("returns 400 when invitationId is missing", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { author: "Bruno", content: "Hi there" } })));
    expect(res.status).toBe(400);
  });

  it("returns 400 for a too-short author name", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, author: "B" } })));
    expect(res.status).toBe(400);
  });

  it("returns 400 for a too-short message", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, content: "h" } })));
    expect(res.status).toBe(400);
  });

  it("returns 404 when the invitation doesn't exist or isn't published", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(404);
  });

  it("blocks a non-owner, non-test-guest message when the invitation isn't active", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({
      id: "inv1", status: "PUBLISHED", requireMessageModeration: false, isPaid: false, userId: "someone-else", createdAt: new Date("2020-01-01"),
    } as never);
    prismaMock.platformConfig.findUnique.mockResolvedValue(null);
    prismaMock.guest.findFirst.mockResolvedValue(makeGuest({ id: "real-oldest" }));
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, guestId: "not-oldest" } })));
    expect(res.status).toBe(403);
  });

  it("allows the test guest to post even when the invitation isn't active", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({
      id: "inv1", status: "PUBLISHED", requireMessageModeration: false, isPaid: false, userId: "someone-else", createdAt: new Date("2020-01-01"),
    } as never);
    prismaMock.platformConfig.findUnique.mockResolvedValue(null);
    prismaMock.guest.findFirst.mockResolvedValue(makeGuest({ id: "the-oldest" }));
    prismaMock.message.create.mockResolvedValue({} as never);
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, guestId: "the-oldest" } })));
    expect(res.status).toBe(200);
  });

  it("auto-approves the message when moderation is off", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({
      id: "inv1", status: "PUBLISHED", requireMessageModeration: false, isPaid: true, userId: "someone-else", createdAt: new Date(),
    } as never);
    prismaMock.message.create.mockResolvedValue({} as never);
    await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(prismaMock.message.create).toHaveBeenCalledWith({ data: { invitationId: "inv1", author: "Bruno", content: "Parabéns aos noivos!", approved: true } });
  });

  it("leaves the message pending when moderation is required", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({
      id: "inv1", status: "PUBLISHED", requireMessageModeration: true, isPaid: true, userId: "someone-else", createdAt: new Date(),
    } as never);
    prismaMock.message.create.mockResolvedValue({} as never);
    await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(prismaMock.message.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ approved: false }) }));
  });

  it("returns 500 on a database error", async () => {
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(500);
  });
});
