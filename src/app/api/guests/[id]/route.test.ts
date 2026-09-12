import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { GET, PUT, DELETE } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

function guestWithInvitation(guestOverrides = {}, invitationOverrides = {}) {
  return {
    ...makeGuest(guestOverrides),
    invitation: makeInvitation({ userId: sessionUser.id, ...invitationOverrides }),
  } as never;
}

beforeEach(() => {
  resetPrismaMock();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/guests/[id]", () => {
  it("returns 404 when the guest doesn't exist", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const res = await withSession(null, () => GET(new Request("http://localhost/x"), makeParams({ id: "g1" })));
    expect(res.status).toBe(404);
  });

  it("returns the full guest record (including nested invitation) to the owner", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x"), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.invitation).toBeDefined();
  });

  it("returns a restricted subset for an unauthenticated request", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await withSession(null, () => GET(new Request("http://localhost/x"), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Object.keys(json).sort()).toEqual(["count", "createdAt", "id", "invitationId", "name", "status"].sort());
  });

  it("returns the restricted subset for an authenticated non-owner too", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x"), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.invitation).toBeUndefined();
  });

  it("returns 500 on a database error", async () => {
    prismaMock.guest.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession(null, () => GET(new Request("http://localhost/x"), makeParams({ id: "g1" })));
    expect(res.status).toBe(500);
  });
});

describe("PUT /api/guests/[id] — public (unauthenticated) RSVP flow", () => {
  it("returns 404 when the guest doesn't exist", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(404);
  });

  it("rejects updating a field other than status/count", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { isPaid: true }));
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "Hacker" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
  });

  it("blocks the update when the invitation isn't active (unpaid, grace period expired) and this isn't the test guest", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(
      guestWithInvitation({ id: "not-oldest" }, { isPaid: false, createdAt: new Date("2026-01-01T00:00:00Z") })
    );
    prismaMock.platformConfig.findUnique.mockResolvedValue(null); // default grace period (24h), long expired
    prismaMock.guest.findFirst.mockResolvedValue(makeGuest({ id: "the-real-oldest-guest" }));

    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "not-oldest" })));
    expect(res.status).toBe(403);
  });

  it("allows the update for the oldest ('test') guest even when the invitation isn't active", async () => {
    const guest = guestWithInvitation({ id: "the-oldest" }, { isPaid: false, createdAt: new Date("2026-01-01T00:00:00Z") });
    prismaMock.guest.findUnique.mockResolvedValue(guest);
    prismaMock.platformConfig.findUnique.mockResolvedValue(null);
    prismaMock.guest.findFirst.mockResolvedValue(makeGuest({ id: "the-oldest" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ id: "the-oldest", status: "CONFIRMED" }));

    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "the-oldest" })));
    expect(res.status).toBe(200);
  });

  it("allows the update outright when the invitation is paid (no grace-period check needed)", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { isPaid: true }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.findFirst).not.toHaveBeenCalled();
  });

  it("rejects once the RSVP deadline (7 days before the event) has passed", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(
      guestWithInvitation({}, { isPaid: true, eventDate: new Date("2026-06-20T00:00:00Z") }) // deadline = 2026-06-13, now = 2026-06-15
    );
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("RSVP_DEADLINE_PASSED");
  });

  it("uses an explicit rsvpDeadlineDate over the event-date-minus-7-days default when present", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(
      guestWithInvitation({}, {
        isPaid: true,
        eventDate: new Date("2026-06-20T00:00:00Z"), // would fail the default 7-day rule
        rsvpDeadlineDate: new Date("2026-06-16T00:00:00Z"), // but this explicit deadline hasn't passed yet
      })
    );
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
  });

  it("rejects an invalid status value", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { isPaid: true }));
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "MAYBE" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
  });

  it.each([-1, 31, 1.5])("rejects an out-of-range/non-integer count (%s)", async (count) => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { isPaid: true }));
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { count } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
  });

  it("returns 403 when a count update would exceed the guest limit", async () => {
    const guest = guestWithInvitation({}, { isPaid: true, tier: "tier1" });
    prismaMock.guest.findUnique.mockResolvedValue(guest);
    prismaMock.invitation.findUnique.mockResolvedValue((guest as { invitation: unknown }).invitation as never);
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "tier1_max_guests", value: "5" } as never);
    prismaMock.guest.findMany.mockResolvedValue([{ count: 5 }] as never);
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { count: 3 } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(403);
  });

  it("updates status and count together on a valid request", async () => {
    const guest = guestWithInvitation({}, { isPaid: true, tier: "tier3" });
    prismaMock.guest.findUnique.mockResolvedValue(guest);
    prismaMock.invitation.findUnique.mockResolvedValue((guest as { invitation: unknown }).invitation as never);
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED", count: 3 }));
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED", count: 3 } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { status: "CONFIRMED", count: 3 } });
  });
});

describe("PUT /api/guests/[id] — authenticated owner flow", () => {
  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "Ana" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
  });

  it("rejects a too-short name", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "A" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
  });

  it("rejects an invalid phone", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { phone: "123" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
  });

  it("clears the phone when explicitly set to an empty string", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.guest.update.mockResolvedValue(makeGuest({ phone: null }));
    await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { phone: "" } }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { phone: null } });
  });

  it.each([-1, 31])("rejects an out-of-range count (%s)", async (count) => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { count } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
  });

  it("returns 403 when a count update would exceed the guest limit", async () => {
    const guest = guestWithInvitation({}, { tier: "tier1" });
    prismaMock.guest.findUnique.mockResolvedValue(guest);
    prismaMock.invitation.findUnique.mockResolvedValue((guest as { invitation: unknown }).invitation as never);
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "tier1_max_guests", value: "5" } as never);
    prismaMock.guest.findMany.mockResolvedValue([{ count: 5 }] as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { count: 3 } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(403);
  });

  it("rejects an invalid status", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "MAYBE" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
  });

  it("clears tableId when set to a falsy value", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { tableId: "" } }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { tableId: null } });
  });

  it("updates name, phone, count, status, tableId, and message together", async () => {
    const guest = guestWithInvitation({}, { tier: "tier3" });
    prismaMock.guest.findUnique.mockResolvedValue(guest);
    prismaMock.invitation.findUnique.mockResolvedValue((guest as { invitation: unknown }).invitation as never);
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", {
      method: "PUT",
      body: { name: "  Ana  ", phone: "841234567", count: 2, status: "CONFIRMED", tableId: "t1", message: "  hi  " },
    }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).toHaveBeenCalledWith({
      where: { id: "g1" },
      data: { name: "Ana", phone: "841234567", count: 2, status: "CONFIRMED", tableId: "t1", message: "hi" },
    });
  });

  it("returns 500 on a database error", async () => {
    prismaMock.guest.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "Ana" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(500);
  });
});

describe("DELETE /api/guests/[id]", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the guest doesn't exist", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
  });

  it("hard-deletes the guest and returns success", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.guest.delete.mockResolvedValue(makeGuest());
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.delete).toHaveBeenCalledWith({ where: { id: "g1" } });
  });

  it("returns 500 with the error message on a database error", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.guest.delete.mockRejectedValue(new Error("constraint violation"));
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "g1" })));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe("constraint violation");
  });
});
