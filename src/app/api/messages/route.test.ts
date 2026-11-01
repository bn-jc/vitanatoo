import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { resetRateLimits } from "@/lib/rate-limit";
import { GET, POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => {
  resetPrismaMock();
  resetRateLimits();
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

  it("returns 400 when invitationId isn't a plain string (no Prisma filter objects)", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, invitationId: { not: "" } } })));
    expect(res.status).toBe(400);
    expect(prismaMock.invitation.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.message.create).not.toHaveBeenCalled();
  });

  it("strips markup from the author and the message before storing them", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({
      id: "inv1", status: "PUBLISHED", requireMessageModeration: false, userId: "someone-else", createdAt: new Date(),
    } as never);
    prismaMock.message.create.mockResolvedValue({} as never);
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {
      invitationId: "inv1",
      author: "<img src=x onerror=alert(1)>Bruno",
      content: "Parabéns! <script>alert(document.cookie)</script><a href=\"javascript:alert(1)\">ver</a>",
    } })));
    expect(res.status).toBe(200);
    expect(prismaMock.message.create).toHaveBeenCalledWith({ data: { invitationId: "inv1", author: "Bruno", content: "Parabéns! alert(document.cookie)ver", approved: true } });
  });

  it("returns 400 for a message that's nothing but markup", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, content: "<script></script><b></b>" } })));
    expect(res.status).toBe(400);
    expect(prismaMock.message.create).not.toHaveBeenCalled();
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

  it("auto-approves the message when moderation is off", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({
      id: "inv1", status: "PUBLISHED", requireMessageModeration: false, userId: "someone-else", createdAt: new Date(),
    } as never);
    prismaMock.message.create.mockResolvedValue({} as never);
    await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(prismaMock.message.create).toHaveBeenCalledWith({ data: { invitationId: "inv1", author: "Bruno", content: "Parabéns aos noivos!", approved: true } });
  });

  it("leaves the message pending when moderation is required", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({
      id: "inv1", status: "PUBLISHED", requireMessageModeration: true, userId: "someone-else", createdAt: new Date(),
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

  it("returns 429 once an IP posts more than 10 messages in 10 minutes, without saving them", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({
      id: "inv1", status: "PUBLISHED", requireMessageModeration: false, userId: "someone-else", createdAt: new Date(),
    } as never);
    prismaMock.message.create.mockResolvedValue({} as never);
    const post = (ip: string) => withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body, headers: { "x-forwarded-for": ip } })));

    for (let i = 0; i < 10; i++) expect((await post("10.2.2.2")).status).toBe(200);
    expect((await post("10.2.2.2")).status).toBe(429);
    expect(prismaMock.message.create).toHaveBeenCalledTimes(10);
    // Someone else can still post, and the same guest can again later.
    expect((await post("10.2.2.3")).status).toBe(200);
    vi.advanceTimersByTime(10 * 60 * 1000 + 1);
    expect((await post("10.2.2.2")).status).toBe(200);
  });
});
