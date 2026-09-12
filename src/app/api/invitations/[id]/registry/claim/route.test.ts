import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { POST } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => resetPrismaMock());

function invitationWithRegistry(items: unknown[], overrides = {}) {
  return makeInvitation({
    userId: sessionUser.id,
    isPaid: true,
    registryItems: JSON.stringify(items),
    ...overrides,
  }) as never;
}

/** Makes invitation.update echo back an invitation built from the registryItems it was asked to save. */
function mockRegistryUpdateEcho() {
  const impl = (args: { data: { registryItems: string } }) =>
    Promise.resolve(invitationWithRegistry(JSON.parse(args.data.registryItems)));
  prismaMock.invitation.update.mockImplementation(impl as unknown as typeof prismaMock.invitation.update);
}

describe("POST /api/invitations/[id]/registry/claim", () => {
  it("returns 400 when itemId is missing", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { action: "claim" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(400);
  });

  it("returns 404 when the invitation doesn't exist", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "claim" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(404);
  });

  it("returns 404 when the item isn't in the registry", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(invitationWithRegistry([{ id: "other" }]));
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "claim" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(404);
  });

  it("returns 400 for an unrecognized action", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(invitationWithRegistry([{ id: "r1" }]));
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "steal" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(400);
  });

  describe("action: claim", () => {
    it("blocks a non-owner claim when the invitation isn't active and the guest isn't the test guest", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(invitationWithRegistry([{ id: "r1" }], { isPaid: false, createdAt: new Date("2020-01-01") }));
      prismaMock.platformConfig.findUnique.mockResolvedValue(null);
      prismaMock.guest.findFirst.mockResolvedValue(makeGuest({ id: "the-real-oldest" }));
      const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "claim", claimedBy: "Bruno", guestId: "not-oldest" } }), makeParams({ id: "inv1" })));
      expect(res.status).toBe(403);
    });

    it("allows the test guest (oldest guest) to claim even when the invitation isn't active", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(invitationWithRegistry([{ id: "r1" }], { isPaid: false, createdAt: new Date("2020-01-01") }));
      prismaMock.platformConfig.findUnique.mockResolvedValue(null);
      prismaMock.guest.findFirst.mockResolvedValue(makeGuest({ id: "the-oldest" }));
      prismaMock.invitation.update.mockResolvedValue(invitationWithRegistry([{ id: "r1", claimed: true, claimedBy: "Bruno" }]));
      const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "claim", claimedBy: "Bruno", guestId: "the-oldest" } }), makeParams({ id: "inv1" })));
      expect(res.status).toBe(200);
    });

    it("returns 400 when the item is already claimed", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(invitationWithRegistry([{ id: "r1", claimed: true, claimedBy: "Someone" }]));
      const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "claim", claimedBy: "Bruno" } }), makeParams({ id: "inv1" })));
      expect(res.status).toBe(400);
    });

    it("returns 400 when claimedBy is missing/blank", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(invitationWithRegistry([{ id: "r1" }]));
      const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "claim", claimedBy: "   " } }), makeParams({ id: "inv1" })));
      expect(res.status).toBe(400);
    });

    it("returns 400 when claimedBy exceeds 100 characters", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(invitationWithRegistry([{ id: "r1" }]));
      const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "claim", claimedBy: "A".repeat(101) } }), makeParams({ id: "inv1" })));
      expect(res.status).toBe(400);
    });

    it("persists the claim and strips claimedBy from the response for a non-owner", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(invitationWithRegistry([{ id: "r1", name: "Toaster" }]));
      mockRegistryUpdateEcho();
      const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "claim", claimedBy: "Bruno" } }), makeParams({ id: "inv1" })));
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.registryItems[0].claimed).toBe(true);
      // Non-owner response always strips claimedBy, even for the claim they just made.
      expect(json.registryItems[0].claimedBy).toBeUndefined();
      const updateCall = prismaMock.invitation.update.mock.calls[0][0];
      const savedItems = JSON.parse((updateCall as { data: { registryItems: string } }).data.registryItems);
      expect(savedItems[0].claimedBy).toBe("Bruno");
    });

    it("shows claimedBy to the owner", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(invitationWithRegistry([{ id: "r1" }]));
      mockRegistryUpdateEcho();
      const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "claim", claimedBy: "Bruno" } }), makeParams({ id: "inv1" })));
      const json = await res.json();
      expect(json.registryItems[0].claimedBy).toBe("Bruno");
    });
  });

  describe("action: unclaim", () => {
    it("returns 403 for a non-owner", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(invitationWithRegistry([{ id: "r1", claimed: true, claimedBy: "Bruno" }]));
      const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "unclaim" } }), makeParams({ id: "inv1" })));
      expect(res.status).toBe(403);
    });

    it("allows the owner to unclaim", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(invitationWithRegistry([{ id: "r1", claimed: true, claimedBy: "Bruno" }]));
      mockRegistryUpdateEcho();
      const res = await withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "unclaim" } }), makeParams({ id: "inv1" })));
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.registryItems[0].claimed).toBe(false);
      expect(json.registryItems[0].claimedBy).toBeUndefined();
    });
  });

  it("returns 500 and logs on an unexpected error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: { itemId: "r1", action: "claim" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(500);
  });
});
