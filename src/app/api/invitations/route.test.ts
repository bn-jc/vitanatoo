import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { GET, POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };
const adminUser = { id: "admin1", phone: "840000000", name: "Admin", role: "ADMIN" };

beforeEach(() => {
  resetPrismaMock();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/invitations", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => GET());
    expect(res.status).toBe(401);
  });

  it("returns the session user's invitations with gracePeriodInfo attached", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([makeInvitation({ userId: sessionUser.id, isPaid: true })]);
    const res = await withSession({ user: sessionUser }, () => GET());
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json[0].gracePeriodInfo).toBeDefined();
    expect(prismaMock.invitation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: sessionUser.id } })
    );
  });

  it("returns 500 and logs on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.findMany.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => GET());
    expect(res.status).toBe(500);
  });
});

describe("POST /api/invitations", () => {
  const body = { title: "My Wedding", brideName: "Ana", groomName: "Bruno" };

  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(401);
  });

  it("returns 403 for an admin session", async () => {
    const res = await withSession({ user: adminUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(403);
  });

  it("rejects an event date in the past", async () => {
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, eventDate: "2020-01-01T00:00:00.000Z" } })));
    expect(res.status).toBe(400);
  });

  it("rejects an event date more than 60 days out", async () => {
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, eventDate: "2026-12-31T00:00:00.000Z" } })));
    expect(res.status).toBe(400);
  });

  it("accepts an event date within the 60-day window", async () => {
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { ...body, eventDate: "2026-07-01T00:00:00.000Z" } })));
    expect(res.status).toBe(200);
  });

  it("creates the invitation as unpaid, owned by the session user", async () => {
    prismaMock.invitation.create.mockResolvedValue(makeInvitation({ userId: sessionUser.id }));
    await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    const createCall = prismaMock.invitation.create.mock.calls[0][0];
    expect(createCall.data.isPaid).toBe(false);
    expect(createCall.data.userId).toBe(sessionUser.id);
  });

  it("returns 500 and logs on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.create.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body })));
    expect(res.status).toBe(500);
  });
});
