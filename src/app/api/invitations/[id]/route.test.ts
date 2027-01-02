import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/storage", async (orig) => ({ ...(await orig<object>()), deleteInvitationAssets: vi.fn().mockResolvedValue(undefined) }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { deleteInvitationAssets } from "@/lib/storage";
import { GET, PUT, DELETE } from "./route";
import { logError } from "@/lib/logger";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana" };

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

  it("returns a non-published invitation to its owner", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ status: "DRAFT", userId: sessionUser.id }) as never);
    const res = await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
  });

  it("hides the preview code from anyone but the owner", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "owner1", status: "PUBLISHED", previewCode: "yeuejhjs" }));
    const guestView = await (await withSession(null, () => GET(new Request("http://localhost/x"), makeParams({ id: "inv1" })))).json();
    expect(guestView.previewCode).toBeNull();
    const ownerView = await (await withSession({ user: sessionUser }, () => GET(new Request("http://localhost/x"), makeParams({ id: "inv1" })))).json();
    expect(ownerView.previewCode).toBe("yeuejhjs");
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

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("allows updating the event date to a future date", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({
      userId: sessionUser.id, eventDate: new Date("2026-12-25T18:00:00Z"),
    }) as never);
    prismaMock.invitation.update.mockResolvedValue(makeInvitation() as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { eventDate: "2026-12-31T00:00:00.000Z" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
  });

  it("rejects an event date in the past", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { eventDate: "2020-01-01T00:00:00.000Z" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(400);
  });

  it("still saves once the wedding has passed when the event date is unchanged", async () => {
    const eventDate = new Date("2026-06-01T18:00:00Z");
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, eventDate }) as never);
    prismaMock.invitation.update.mockResolvedValue(makeInvitation({ userId: sessionUser.id, eventDate, thankYouEnabled: true }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", {
      method: "PUT", body: { eventDate: eventDate.toISOString(), thankYouEnabled: true },
    }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
  });

  it("rejects invalid thank-you settings", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    for (const bad of [{ thankYouDaysAfter: 31 }, { thankYouDaysAfter: "2" }]) {
      const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: bad }), makeParams({ id: "inv1" })));
      expect(res.status).toBe(400);
    }
    expect(prismaMock.invitation.update).not.toHaveBeenCalled();
  });

  it("rejects an unknown confirmation-card style", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { rsvpCardStyle: "poster" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(400);
    expect(prismaMock.invitation.update).not.toHaveBeenCalled();
  });

  it("rejects an unknown confirmation-card theme", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { rsvpCardTheme: "sepia" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(400);
    expect(prismaMock.invitation.update).not.toHaveBeenCalled();
  });

  it("saves a valid confirmation-card style", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    prismaMock.invitation.update.mockResolvedValue(makeInvitation({ rsvpCardStyle: "photo" }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { rsvpCardStyle: "photo" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.invitation.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ rsvpCardStyle: "photo" }) }));
  });

  it("rejects a share title over the length limit", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { shareTitle: "x".repeat(101) } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(400);
    expect(prismaMock.invitation.update).not.toHaveBeenCalled();
  });

  it("saves a trimmed share title, and a blank one as null", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    prismaMock.invitation.update.mockResolvedValue(makeInvitation() as never);
    await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { shareTitle: "  Casamento de Luy & Ben " } }), makeParams({ id: "inv1" })));
    expect(prismaMock.invitation.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ shareTitle: "Casamento de Luy & Ben" }) }));
    await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { shareTitle: "   " } }), makeParams({ id: "inv1" })));
    expect(prismaMock.invitation.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ shareTitle: null }) }));
  });

  it.each([
    [{ dateStyle: "poster" }],
    [{ openTheme: "sepia" }],
    [{ programStyle: "grid" }],
    [{ verseText: "x".repeat(201) }],
    [{ verseRef: "x".repeat(61) }],
    [{ coupleNote: "x".repeat(401) }],
    [{ coupleNote: 42 }],
    [{ closingText: "x".repeat(401) }],
    [{ closingFocus: "top" }],
    [{ closingSignature: "x".repeat(81) }],
    [{ closingPlacement: "top" }],
    [{ splashFocus: "50% 25%; color: red" }],
    [{ splashFocus: "120% 0%" }],
    [{ storyFocus: "center" }],
    [{ brideFocus: "50% 200%" }],
    [{ groomFocus: 50 }],
    [{ galleryImages: [{ url: "a.jpg", focus: "50% 25%; color: red" }] }],
    [{ galleryImages: [{ url: "a.jpg", focus: null }] }],
  ])("rejects an invalid optional extra: %j", async (extra) => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: extra }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(400);
    expect(prismaMock.invitation.update).not.toHaveBeenCalled();
  });

  it("saves the optional extras, trimming text and turning blank text into null", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    prismaMock.invitation.update.mockResolvedValue(makeInvitation() as never);
    const body = { splashFocus: "40% 10%", storyFocus: "60% 40%", brideFocus: "35% 50%", groomFocus: null, galleryImages: [{ url: "a.jpg", focus: "30% 20%" }, { url: "b.jpg" }], dateStyle: "calendar", programStyle: null, verseText: "  Tudo crê ", verseRef: "1 Cor 13:7", coupleNote: "   ", closingText: "  Deus ouviu o nosso clamor. ", closingFocus: "50% 30%", closingSignature: " Com amor, Família Matlombe ", closingPlacement: "messages", showSeatMap: true };
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.invitation.update).toHaveBeenLastCalledWith(expect.objectContaining({
      data: expect.objectContaining({ splashFocus: "40% 10%", storyFocus: "60% 40%", brideFocus: "35% 50%", groomFocus: null, galleryImages: JSON.stringify([{ url: "a.jpg", focus: "30% 20%" }, { url: "b.jpg" }]), dateStyle: "calendar", programStyle: null, verseText: "Tudo crê", verseRef: "1 Cor 13:7", coupleNote: null, closingText: "Deus ouviu o nosso clamor.", closingFocus: "50% 30%", closingSignature: "Com amor, Família Matlombe", closingPlacement: "messages", showSeatMap: true }),
    }));
  });

  it("stores the closing photo's default position (the end) as null", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    prismaMock.invitation.update.mockResolvedValue(makeInvitation() as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { closingPlacement: "end" } }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.invitation.update).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ closingPlacement: null }) }));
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
    prismaMock.invitation.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "inv1" })));
    expect(res.status).toBe(500);
    expect(logError).toHaveBeenCalledWith("Update invitation", expect.any(Error));
  });
});

describe("DELETE /api/invitations/[id]", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }) as never);
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(401);
  });

  it("deletes storage assets before hard-deleting the invitation", async () => {
    const invitation = makeInvitation({ id: "inv1", userId: sessionUser.id });
    prismaMock.invitation.findUnique.mockResolvedValue(invitation as never);
    prismaMock.invitation.findMany.mockResolvedValue([]);
    prismaMock.invitation.delete.mockResolvedValue(invitation as never);
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(200);
    expect(deleteInvitationAssets).toHaveBeenCalledWith(invitation, new Set());
    expect(prismaMock.invitation.delete).toHaveBeenCalledWith({ where: { id: "inv1" } });
  });

  it("returns 500 without the database's own words on an error", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    prismaMock.invitation.findMany.mockResolvedValue([]);
    prismaMock.invitation.delete.mockRejectedValue(new Error("constraint violation"));
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "inv1" })));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe("Não foi possível apagar o convite.");
  });
});

describe("PUT /api/invitations/[id] publishing on the shared app", () => {
  const publish = () => withSession({ user: sessionUser }, () =>
    PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "PUBLISHED" } }), makeParams({ id: "inv1" })));

  beforeEach(() => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    prismaMock.invitation.update.mockResolvedValue(makeInvitation({ id: "inv1", userId: sessionUser.id, status: "PUBLISHED" }));
  });
  afterEach(() => vi.unstubAllEnvs());

  const save = (body: object, admin?: object) => withSession({ user: sessionUser, ...(admin ? { admin } : {}) } as never, () =>
    PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "inv1" })));
  const has = (overrides: Parameters<typeof makeInvitation>[0]) =>
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ id: "inv1", userId: sessionUser.id, brideName: "Ana", groomName: "Rui", ...overrides }));
  const people = (count: number) => prismaMock.guest.aggregate.mockResolvedValue({ _sum: { count } } as never);
  const soon = new Date("2026-08-01T00:00:00Z");

  it("publishes free with up to 50 people, noting when", async () => {
    has({ status: "DRAFT", eventDate: soon });
    people(50);
    prismaMock.invitation.count.mockResolvedValue(0);
    expect((await publish()).status).toBe(200);
    expect(prismaMock.invitation.update.mock.calls[0][0].data).toMatchObject({ status: "PUBLISHED", publishedAt: new Date("2026-06-15T12:00:00Z") });
  });

  it("doesn't publish free with more", async () => {
    has({ status: "DRAFT", eventDate: soon });
    people(101);
    const res = await publish();
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: "PLAN_REQUIRED" });
    expect(prismaMock.invitation.update).not.toHaveBeenCalled();
  });

  it("fixes the names once published, draft again or not, but for us and for invitations from before", async () => {
    const published = { status: "DRAFT", eventDate: soon, publishedAt: new Date("2026-06-01") } as const;
    has(published);
    expect((await save({ brideName: "Marta" })).status).toBe(403);
    expect((await save({ brideName: "Ana", groomName: "Rui", location: "Beira" })).status).toBe(200);
    expect((await save({ brideName: "Anna" }, { id: "adm" })).status).toBe(200);
    has({ ...published, oldTerms: true });
    expect((await save({ brideName: "Marta" })).status).toBe(200);
    has({ status: "DRAFT", eventDate: soon });
    expect((await save({ brideName: "Marta" })).status).toBe(200);
  });

  it("moves the date until the event, not after, and never removes a published one's", async () => {
    has({ status: "PUBLISHED", eventDate: soon });
    expect((await save({ eventDate: "2026-09-01" })).status).toBe(200);
    expect((await save({ eventDate: "" })).status).toBe(400);
    has({ status: "PUBLISHED", eventDate: new Date("2026-06-14T00:00:00Z") });
    expect((await save({ eventDate: "2026-09-01" })).status).toBe(403);
    // The dashboard sends the whole invitation back: the same date is fine.
    expect((await save({ eventDate: "2026-06-14T00:00:00.000Z" })).status).toBe(200);
  });

  it("keeps the link once published, back in draft and on old terms too, except for an admin", async () => {
    for (const published of [{ status: "PUBLISHED" }, { status: "DRAFT", publishedAt: soon }, { status: "PUBLISHED", oldTerms: true }]) {
      has({ ...published, slug: "sabado" });
      const res = await save({ slug: "domingo" });
      expect(res.status).toBe(403);
      expect((await res.json()).error).toContain("endereço");
    }
    expect(prismaMock.invitation.update).not.toHaveBeenCalled();
    expect((await save({ slug: "sabado", location: "Beira" })).status).toBe(200);

    // The slug's own lookup finds nobody else with it.
    const mine = makeInvitation({ id: "inv1", userId: sessionUser.id, status: "PUBLISHED", slug: "sabado" });
    prismaMock.invitation.findUnique.mockImplementation((async ({ where }: { where: { id?: string } }) => (where.id ? mine : null)) as never);
    vi.stubEnv("ADMIN_PHONES", "849999999");
    expect((await save({ slug: "domingo" })).status).toBe(403);
    expect((await save({ slug: "domingo" }, { id: "adm", phone: "849999999", name: null })).status).toBe(200);
    vi.stubEnv("ADMIN_PHONES", sessionUser.phone);
    expect((await save({ slug: "domingo" })).status).toBe(200);
    vi.stubEnv("INSTANCE_MODE", "couple");
    vi.stubEnv("ADMIN_PHONES", "");
    expect((await save({ slug: "domingo" })).status).toBe(200);
  });

  it("changes the link of a draft", async () => {
    const draft = makeInvitation({ id: "inv1", userId: sessionUser.id, status: "DRAFT", slug: "sabado" });
    prismaMock.invitation.findUnique.mockImplementation((async ({ where }: { where: { id?: string } }) => (where.id ? draft : null)) as never);
    expect((await save({ slug: "domingo" })).status).toBe(200);
  });

  it("publishes with a plan", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ id: "inv1", userId: sessionUser.id, status: "DRAFT", planId: "p1" }));
    prismaMock.plan.findUnique.mockResolvedValue({ id: "p1", name: "Essencial", eventType: "wedding" } as never);
    expect((await publish()).status).toBe(200);
  });

  it("keeps saving one already published, even without a plan", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ id: "inv1", userId: sessionUser.id, status: "PUBLISHED" }));
    expect((await publish()).status).toBe(200);
  });
});
