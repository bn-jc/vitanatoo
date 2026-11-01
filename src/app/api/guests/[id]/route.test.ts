import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/whatsapp")>()),
  sendWhatsAppTemplate: vi.fn(),
}));
vi.mock("@/lib/whatsapp-header-image", () => ({ renderConfirmationHeader: vi.fn() }));
// after() only works inside a real request scope; queue its tasks instead so
// tests can check the response is sent before they run.
const afterTasks = vi.hoisted(() => [] as Array<() => unknown>);
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => unknown) => { afterTasks.push(task); },
}));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { resetRateLimits } from "@/lib/rate-limit";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { sendWhatsAppTemplate } from "@/lib/whatsapp";
import { renderConfirmationHeader } from "@/lib/whatsapp-header-image";
import { GET, PUT, DELETE } from "./route";

const sendMock = vi.mocked(sendWhatsAppTemplate);
const renderCardMock = vi.mocked(renderConfirmationHeader);
const CARD_PNG = Buffer.from("card");

async function runAfterTasks() {
  while (afterTasks.length) await afterTasks.shift()!();
}

/** PUT, then run whatever it deferred with after() (the WhatsApp reply). */
async function putAndNotify(...args: Parameters<typeof PUT>) {
  const res = await PUT(...args);
  await runAfterTasks();
  return res;
}

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

function guestWithInvitation(guestOverrides = {}, invitationOverrides = {}) {
  return {
    ...makeGuest(guestOverrides),
    invitation: makeInvitation({ userId: sessionUser.id, ...invitationOverrides }),
  } as never;
}

beforeEach(() => {
  resetPrismaMock();
  resetRateLimits();
  afterTasks.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z"));
  sendMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1" });
  renderCardMock.mockReset().mockResolvedValue(CARD_PNG);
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

  it("returns a restricted subset for an unauthenticated request, including tableId and message", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ tableId: "t1", message: "Mal posso esperar!" }));
    const res = await withSession(null, () => GET(new Request("http://localhost/x"), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(Object.keys(json).sort()).toEqual(["attendingCount", "companionNames", "count", "createdAt", "id", "invitationId", "message", "name", "status", "tableId"].sort());
    expect(json.tableId).toBe("t1");
    expect(json.message).toBe("Mal posso esperar!");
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

  it("rejects updating a field other than status", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "Hacker" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
  });

  it("allows the update", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
  });

  it("rejects once the RSVP deadline (7 days before the event) has passed", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(
      guestWithInvitation({}, { eventDate: new Date("2026-06-20T00:00:00Z") }) // deadline = 2026-06-13, now = 2026-06-15
    );
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("RSVP_DEADLINE_PASSED");
  });

  it("uses an explicit rsvpDeadlineDate over the event-date-minus-7-days default when present", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(
      guestWithInvitation({}, {
        eventDate: new Date("2026-06-20T00:00:00Z"), // would fail the default 7-day rule
        rsvpDeadlineDate: new Date("2026-06-16T00:00:00Z"), // but this explicit deadline hasn't passed yet
      })
    );
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
  });

  it("accepts an RSVP on the deadline day itself — guests are told \"confirme até o dia X\"", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(
      guestWithInvitation({}, { rsvpDeadlineDate: new Date("2026-06-15T00:00:00Z") }) // today (now = 2026-06-15 14:00 Maputo)
    );
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
  });

  it("rejects the day after an explicit deadline", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(
      guestWithInvitation({}, { rsvpDeadlineDate: new Date("2026-06-14T00:00:00Z") }) // yesterday
    );
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("RSVP_DEADLINE_PASSED");
  });

  it("returns 429 once an IP sends more than 20 updates in a minute", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "PENDING" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    const put = (ip: string) => withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "PENDING" }, headers: { "x-forwarded-for": ip } }), makeParams({ id: "g1" })));
    for (let i = 0; i < 20; i++) expect((await put("10.1.1.1")).status).toBe(200);
    expect((await put("10.1.1.1")).status).toBe(429);
    expect((await put("10.1.1.2")).status).toBe(200);
  });

  it("rejects an invalid status value", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "MAYBE" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
  });

  // How many people the invite is for is the couple's to set: it goes on the
  // confirmation card ("Válido para N pessoas") and into their headcount.
  it.each([{ count: 30 }, { count: 0 }, { status: "CONFIRMED", count: 3 }])("never lets a guest change their count (%o)", async (body) => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 2 }));
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("saves a confirmation", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.update).toHaveBeenCalledWith({
      where: { id: "g1" },
      data: { status: "CONFIRMED", respondedAt: new Date("2026-06-15T12:00:00Z") },
    });
  });

  it("stamps respondedAt when the guest declines", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "DECLINED" }));
    await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "DECLINED" } }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).toHaveBeenCalledWith({
      where: { id: "g1" },
      data: { status: "DECLINED", respondedAt: new Date("2026-06-15T12:00:00Z") },
    });
  });

  it("saves the names of the others in the party when the couple asks for them", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 3 }, { askCompanionNames: true }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const body = { status: "CONFIRMED", companionNames: [" Carlos ", ""] };
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.update).toHaveBeenCalledWith({
      where: { id: "g1" },
      data: { status: "CONFIRMED", respondedAt: new Date("2026-06-15T12:00:00Z"), companionNames: JSON.stringify(["Carlos"]) },
    });
  });

  it("strips markup from the names, even when sent as JSON with escaped tags", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 3 }, { askCompanionNames: true }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const body = { status: "CONFIRMED", companionNames: String.raw`["\u003cscript\u003eCarlos\u003c/script\u003e", "<b>Dora</b>"]` };
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ companionNames: JSON.stringify(["Carlos", "Dora"]) }) }));
  });

  it("clears the names when the guest removes them all", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 3, companionNames: JSON.stringify(["Rui"]) }, { askCompanionNames: true }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const body = { status: "CONFIRMED", companionNames: [] };
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ companionNames: null }) }));
  });

  it("clears the names when the guest leaves them all blank", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 2 }, { askCompanionNames: true }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const body = { status: "CONFIRMED", companionNames: ["  "] };
    await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ companionNames: null }) }));
  });

  it("saves how many are coming when fewer, and the couple asks", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 4 }, { askAttendingCount: true }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const body = { status: "CONFIRMED", attendingCount: 3 };
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ attendingCount: 3 }) }));
  });

  it("stores 'everyone' as null", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 4, attendingCount: 2 }, { askAttendingCount: true }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const body = { status: "CONFIRMED", attendingCount: 4 };
    await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ attendingCount: null }) }));
  });

  it("refuses more people than invited", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 2 }, { askAttendingCount: true }));
    const body = { status: "CONFIRMED", attendingCount: 3 };
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("refuses how many are coming when the couple doesn't ask", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 4 }));
    const body = { status: "CONFIRMED", attendingCount: 3 };
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("checks companion names against how many are coming", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 4 }, { askAttendingCount: true, askCompanionNames: true }));
    const body = { status: "CONFIRMED", attendingCount: 2, companionNames: ["Rui", "Sara"] };
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("refuses companion names when the couple doesn't ask for them", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 2 }));
    const body = { status: "CONFIRMED", companionNames: ["Carlos"] };
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("refuses more names than the others the invite is for", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 2 }, { askCompanionNames: true }));
    const body = { status: "CONFIRMED", companionNames: ["Carlos", "Dora"] };
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("doesn't stamp respondedAt for a reset to PENDING", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "PENDING" } }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { status: "PENDING" } });
  });
});

describe("PUT /api/guests/[id] — auto WhatsApp notification on RSVP decision", () => {
  const answer = (status: string, body: object = {}) =>
    withSession(null, () => putAndNotify(makeRequest("http://localhost/x", { method: "PUT", body: { status, ...body } }), makeParams({ id: "g1" })));

  beforeEach(() => {
    prismaMock.sentMessage.create.mockResolvedValue({} as never);
  });

  it("answers the guest before drawing or sending the WhatsApp reply", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "849876543", status: "PENDING" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { status: "CONFIRMED" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(renderCardMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();

    expect((await res.json()).whatsappReply).toBe("SENDING");

    await runAfterTasks();
    expect(sendMock).toHaveBeenCalledTimes(1);
  });

  it("sends the confirmation template with the guest's card and logs what they got", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "849876543", status: "PENDING", name: "Augusto Condela e esposa", slug: "augusto" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED", count: 2 }));
    expect((await answer("CONFIRMED")).status).toBe(200);

    expect(renderCardMock).toHaveBeenCalledTimes(1);
    const sent = sendMock.mock.calls[0][0];
    expect(sent).toMatchObject({
      recipient: "849876543",
      template: { name: "vitana_confirmacao_presenca", params: { nome: "Augusto Condela e esposa", pessoas: "2 pessoas" } },
      headerImage: { data: CARD_PNG, fileName: "confirmacao-augusto.png" },
    });
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ channel: "WHATSAPP", recipient: "849876543", message: sent.template.preview, status: "SENT", messageId: "wamid.1" }) })
    );
  });

  it("counts only the people coming", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "849876543", status: "PENDING", count: 4 }, { askAttendingCount: true }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED", count: 4, attendingCount: 3 }));
    await answer("CONFIRMED", { attendingCount: 3 });
    expect(renderCardMock.mock.calls[0][2]).toBe(3);
    expect(sendMock.mock.calls[0][0].template.params.pessoas).toBe("3 pessoas");
  });

  it("logs a FAILED reply, and still answers 200, when the card can't be drawn", async () => {
    renderCardMock.mockRejectedValue(new Error("render failed"));
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "849876543", status: "PENDING" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    expect((await answer("CONFIRMED")).status).toBe(200);
    expect(sendMock).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "FAILED" }) }));
  });

  it("sends the refusal template, without an image, when the guest declines", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "849876543", status: "PENDING" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "DECLINED" }));
    await answer("DECLINED");
    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ template: expect.objectContaining({ name: "vitana_recusa_presenca" }), headerImage: null }));
    expect(renderCardMock).not.toHaveBeenCalled();
  });

  it("does not send when the status is resubmitted unchanged", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "849876543", status: "CONFIRMED" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const res = await answer("CONFIRMED");
    expect(sendMock).not.toHaveBeenCalled();
    expect((await res.json()).whatsappReply).toBeUndefined();
  });

  it("stops replying after 3 decisions an hour from the same guest, so a flip-flopping script can't flood them", async () => {
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    const flip = (from: string, to: string) => {
      prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ id: "g1", phone: "849876543", status: from }));
      return answer(to);
    };
    for (let i = 0; i < 3; i++) await flip(i % 2 ? "CONFIRMED" : "DECLINED", i % 2 ? "DECLINED" : "CONFIRMED");
    expect(sendMock).toHaveBeenCalledTimes(3);

    const res = await flip("CONFIRMED", "DECLINED");
    expect(res.status).toBe(200);
    expect(prismaMock.guest.update).toHaveBeenCalledTimes(4);
    expect(sendMock).toHaveBeenCalledTimes(3);

    vi.advanceTimersByTime(60 * 60 * 1000 + 1);
    await flip("DECLINED", "CONFIRMED");
    expect(sendMock).toHaveBeenCalledTimes(4);
  });

  it("does not send (or save anything) for a count change, which guests can't make", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "849876543", status: "CONFIRMED" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ count: 3 }));
    await withSession(null, () => putAndNotify(makeRequest("http://localhost/x", { method: "PUT", body: { count: 3 } }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("does not send when the invitation has notifyGuestOnRsvp disabled", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "849876543", status: "PENDING" }, { notifyGuestOnRsvp: false }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    await answer("CONFIRMED");
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("does not send when the guest has no phone number", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: null, status: "PENDING" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    await answer("CONFIRMED");
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("still returns 200 and logs a FAILED SentMessage when sending fails, without breaking the RSVP update", async () => {
    sendMock.mockResolvedValue({ success: false });
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: "849876543", status: "PENDING" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ status: "CONFIRMED" }));
    expect((await answer("CONFIRMED")).status).toBe(200);
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "FAILED" }) })
    );
  });
});

describe("PUT /api/guests/[id] — authenticated owner flow", () => {
  it("lets the owner set how many are coming, and resets it to everyone when the party shrinks to it", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 4 }));
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { attendingCount: 2 } }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).toHaveBeenLastCalledWith({ where: { id: "g1" }, data: { attendingCount: 2 } });

    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 4, attendingCount: 2 }));
    await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { count: 2, attendingCount: 2 } }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).toHaveBeenLastCalledWith({ where: { id: "g1" }, data: { count: 2, attendingCount: null } });
  });

  it("lets the owner set companion names even with askCompanionNames off", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 3 }));
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    const body = { companionNames: JSON.stringify(["Rui", "Sara"]) };
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { companionNames: JSON.stringify(["Rui", "Sara"]) } });
  });

  it("checks companion names against the new party size", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 3 }));
    const body = { count: 2, companionNames: JSON.stringify(["Rui", "Sara"]) };
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("leaves the stored names alone when an unrelated edit sends them back unchanged", async () => {
    const stored = JSON.stringify(["Rui", "Sara"]);
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ count: 2, companionNames: stored }));
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    const body = { status: "CONFIRMED", companionNames: stored };
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { status: "CONFIRMED" } });
  });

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

  it("moves the guest into one of the invitation's own groups", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ invitationId: "inv1" }));
    prismaMock.guestGroup.findUnique.mockResolvedValue({ id: "grp1", name: "Amigos", invitationId: "inv1" } as never);
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { groupId: "grp1" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { groupId: "grp1" } });
  });

  it("rejects a group that belongs to another invitation", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ invitationId: "inv1" }));
    prismaMock.guestGroup.findUnique.mockResolvedValue({ id: "grp1", name: "Amigos", invitationId: "other-inv" } as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { groupId: "grp1" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("clears the group when groupId is null", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ groupId: "grp1" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { groupId: null } }), makeParams({ id: "g1" })));
    expect(prismaMock.guestGroup.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { groupId: null } });
  });

  it("rejects groupId from a public (unauthenticated) request", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await withSession(null, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { groupId: "grp1" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("updates name, phone, count, status, tableId, and message together", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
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

  it("replaces a changed link with the slugified custom text plus a random code", async () => {
    prismaMock.guest.findUnique
      .mockResolvedValueOnce(guestWithInvitation({ slug: "convidado-teste" }))
      .mockResolvedValueOnce(null);
    prismaMock.guest.update.mockResolvedValue(makeGuest({ slug: "mauro-cumbe-abcdefgh" }));
    await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { slug: "Mauro Cumbe" } }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { slug: expect.stringMatching(/^mauro-cumbe-[a-z]{8}$/) } });
  });

  it("leaves the link alone when the form sends the current one back", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ slug: "ana-silva-yeuejhjs" }));
    prismaMock.guest.update.mockResolvedValue(makeGuest({ name: "Ana" }));
    await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { name: "Ana", slug: "ana-silva-yeuejhjs" } }), makeParams({ id: "g1" })));
    const updateData = prismaMock.guest.update.mock.calls[0][0].data as Record<string, unknown>;
    expect(updateData.slug).toBeUndefined();
    expect(prismaMock.guest.findUnique).toHaveBeenCalledTimes(1);
  });

  it("draws a new code when the first one is already used by another guest", async () => {
    prismaMock.guest.findUnique
      .mockResolvedValueOnce(guestWithInvitation({ slug: "convidado-teste" }))
      .mockResolvedValueOnce({ id: "other-guest" } as never)
      .mockResolvedValueOnce(null);
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { slug: "mauro-cumbe" } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { slug: expect.stringMatching(/^mauro-cumbe-[a-z]{8}$/) } });
  });

  it("returns 400 when the slug is cleared to an empty string", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { slug: "  " } }), makeParams({ id: "g1" })));
    expect(res.status).toBe(400);
  });

  it("never sets the bare 'preview' segment as a link", async () => {
    prismaMock.guest.findUnique
      .mockResolvedValueOnce(guestWithInvitation())
      .mockResolvedValueOnce(null);
    prismaMock.guest.update.mockResolvedValue(makeGuest());
    await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { slug: "preview" } }), makeParams({ id: "g1" })));
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { slug: expect.stringMatching(/^preview-[a-z]{8}$/) } });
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
