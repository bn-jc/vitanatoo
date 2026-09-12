import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/r2", () => ({ deleteInvitationAssets: vi.fn().mockResolvedValue(undefined) }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { deleteInvitationAssets } from "@/lib/r2";
import { GET, PUT, DELETE } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };
const adminUser = { id: "admin1", phone: "840000000", name: "Admin", role: "ADMIN" };

beforeEach(() => {
  resetPrismaMock();
  vi.mocked(deleteInvitationAssets).mockClear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/invitations/[id]", () => {
  it("returns 404 when the invitation doesn't exist", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    const res = await withSession(null, () => GET(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(404);
  });

  it("hides a non-published invitation from an unauthenticated request (404, not 401)", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ status: "DRAFT" }) as never);
    const res = await withSession(null, () => GET(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(404);
  });

  it("hides a non-published invitation from a non-owner", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ status: "DRAFT", userId: "someone-else" }) as never);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(404);
  });

  it("returns a non-published invitation to its owner, with gracePeriodInfo attached", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ status: "DRAFT", userId: sessionUser.id, isPaid: true }) as never);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.gracePeriodInfo).toBeDefined();
  });

  it("returns a published invitation publicly, stripping claimedBy from registry items", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({
      status: "PUBLISHED",
      userId: "someone-else",
      isPaid: true,
      registryItems: JSON.stringify([{ id: "r1", name: "Toaster", claimed: true, claimedBy: "Secret Name" }]),
    }) as never);
    const res = await withSession(null, () => GET(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.registryItems[0].claimedBy).toBeUndefined();
    expect(json.registryItems[0].claimed).toBe(true);
  });

  it("keeps claimedBy visible to the owner", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({
      status: "PUBLISHED",
      userId: sessionUser.id,
      isPaid: true,
      registryItems: JSON.stringify([{ id: "r1", name: "Toaster", claimedBy: "Secret Name" }]),
    }) as never);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    const json = await res.json();
    expect(json.registryItems[0].claimedBy).toBe("Secret Name");
  });

  it("forces isPaid:true for a non-owner while an active (unpaid) grace period is running", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({
      status: "PUBLISHED", userId: "someone-else", isPaid: false, createdAt: new Date("2026-06-15T11:00:00Z"),
    }) as never);
    prismaMock.platformConfig.findUnique.mockResolvedValue(null); // default 24h grace period, still active (1h elapsed)
    const res = await withSession(null, () => GET(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    const json = await res.json();
    expect(json.isPaid).toBe(true);
  });

  it("returns 500 on a database error", async () => {
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession(null, () => GET(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(500);
  });
});

describe("PUT /api/invitations/[id]", () => {
  const body = { title: "Updated Title" };

  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("returns 403 for an admin session (admins can't manage invitations)", async () => {
    const res = await withSession({ user: adminUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(403);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it.each([
    ["tier1", 4],
    ["tier2", 8],
    ["tier3", 20],
  ])("rejects more gallery images than the %s limit (%i)", async (tier, limit) => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, tier: tier as never }) as never);
    const images = Array.from({ length: limit + 1 }, (_, i) => `https://cdn.example.com/${i}.jpg`);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { galleryImages: images } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(400);
  });

  it("allows exactly the tier's gallery image limit", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, tier: "tier1" }) as never);
    prismaMock.invitation.update.mockResolvedValue(makeInvitation() as never);
    const images = Array.from({ length: 4 }, (_, i) => `https://cdn.example.com/${i}.jpg`);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { galleryImages: images } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
  });

  it("rejects changing the event date once the invitation is paid", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({
      userId: sessionUser.id, isPaid: true, eventDate: new Date("2026-12-25T00:00:00Z"),
    }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { eventDate: "2026-12-31T00:00:00.000Z" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(400);
  });

  it("allows re-submitting the same event date (same calendar day) while paid", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({
      userId: sessionUser.id, isPaid: true, eventDate: new Date("2026-12-25T18:00:00Z"),
    }) as never);
    prismaMock.invitation.update.mockResolvedValue(makeInvitation() as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { eventDate: "2026-12-25T20:00:00.000Z" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
  });

  it("rejects an event date in the past", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, isPaid: false }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { eventDate: "2020-01-01T00:00:00.000Z" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(400);
  });

  it("updates and returns the client-shaped invitation on success", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    prismaMock.invitation.update.mockResolvedValue(makeInvitation({ title: "Updated Title" }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.title).toBe("Updated Title");
  });

  it("returns 500 and logs on an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(500);
  });
});

describe("DELETE /api/invitations/[id]", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("returns 403 for an admin session", async () => {
    const res = await withSession({ user: adminUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(403);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }) as never);
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("deletes R2 assets before hard-deleting the invitation", async () => {
    const invitation = makeInvitation({ userId: sessionUser.id });
    prismaMock.invitation.findUnique.mockResolvedValue(invitation as never);
    prismaMock.invitation.delete.mockResolvedValue(invitation as never);
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
    expect(deleteInvitationAssets).toHaveBeenCalledWith(invitation);
    expect(prismaMock.invitation.delete).toHaveBeenCalledWith({ where: { id: "inv1" } });
  });

  it("returns 500 with the error message on a database error", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    prismaMock.invitation.delete.mockRejectedValue(new Error("constraint violation"));
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe("constraint violation");
  });
});
