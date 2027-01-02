import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsAppTemplate: vi.fn() }));
vi.mock("@/lib/whatsapp-header-image", () => ({ renderInviteHeader: vi.fn() }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { sendWhatsAppTemplate } from "@/lib/whatsapp";
import { renderInviteHeader } from "@/lib/whatsapp-header-image";
import { POST } from "./route";

const sendMock = vi.mocked(sendWhatsAppTemplate);
const renderInviteHeaderMock = vi.mocked(renderInviteHeader);
const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

beforeEach(() => {
  resetPrismaMock();
  vi.stubEnv("APP_URL", "https://luyben.vitana.rsvp");
  sendMock.mockReset().mockResolvedValue({ success: true, messageId: "wamid.1" });
  renderInviteHeaderMock.mockReset().mockResolvedValue(Buffer.from("banner"));
  prismaMock.sentMessage.create.mockResolvedValue({} as never);
  prismaMock.sentMessage.count.mockResolvedValue(0);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function guestWithInvitation(guestOverrides = {}, invitationOverrides = {}) {
  return {
    ...makeGuest({ id: "g1", phone: "841234567", status: "PENDING", ...guestOverrides }),
    invitation: makeInvitation({ userId: sessionUser.id, slug: "sabado", status: "PUBLISHED", ...invitationOverrides }),
    table: null,
  } as never;
}

const send = (body: object = {}) =>
  withSession({ user: sessionUser }, () => POST(makeRequest("http://localhost/x", { method: "POST", body }), makeParams({ id: "g1" })));

describe("POST /api/guests/[id]/notify", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => POST(makeRequest("http://localhost/x", { method: "POST", body: {} }), makeParams({ id: "g1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the guest doesn't exist, same as another owner's guest", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    expect((await send()).status).toBe(401);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { userId: "someone-else" }));
    expect((await send()).status).toBe(401);
  });

  it("refuses a WhatsApp while the invitation is a draft, but still records one sent by hand", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { status: "DRAFT" }));
    expect((await send({ channel: "WHATSAPP" })).status).toBe(409);
    expect(sendMock).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).not.toHaveBeenCalled();
    expect((await send({ channel: "MANUAL", message: "olá" })).status).toBe(200);
  });

  it("sends a birthday's guest the birthday invitation template, not the wedding's", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ name: "Rui" }, { type: "birthday", honoreeName: "Ayla", honoreePronoun: "ela", honoreeAge: 1, brideName: "", groomName: "" }));

    const res = await send({ channel: "WHATSAPP" });

    expect(res.status).toBe(200);
    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({
      template: expect.objectContaining({
        name: "vitana_convite_aniversario",
        params: expect.objectContaining({ nome: "Rui", festa: "1.º aniversário da Ayla" }),
        quickReplies: ["rsvp:g1:CONFIRMED", "rsvp:g1:DECLINED"],
      }),
    }));
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ message: expect.stringContaining("Os familiares da Ayla têm o prazer de o(a) convidar para o 1.º aniversário da Ayla") }),
    }));
  });

  it("still logs a birthday guest marked as contacted by hand", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { type: "birthday", honoreeName: "Ayla", brideName: "", groomName: "" }));

    const res = await send({ channel: "MANUAL", message: "Olá Rui! É com muito gosto..." });

    expect(res.status).toBe(200);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("sends a guest never reached the invitation template, with their image, and logs what they got", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ name: "Felix Machango" }));

    const res = await send({ message: "texto escrito no separador" });

    expect(res.status).toBe(200);
    expect(sendMock).toHaveBeenCalledWith({
      recipient: "841234567",
      template: expect.objectContaining({ name: "vitana_convite_casamento", quickReplies: ["rsvp:g1:CONFIRMED", "rsvp:g1:DECLINED"] }),
      headerImage: { data: Buffer.from("banner"), fileName: expect.stringMatching(/\.png$/) },
    });
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ channel: "WHATSAPP", status: "SENT", messageId: "wamid.1", message: expect.stringContaining("Estimado(a) Felix Machango") }),
    }));
  });

  it("sends to both numbers, logging each, and succeeds when only one goes through", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ secondPhone: "861234567" }));
    sendMock.mockImplementation(async ({ recipient }) => (recipient === "861234567" ? { success: true, messageId: "wamid.2" } : { success: false }));

    expect((await send({ channel: "WHATSAPP" })).status).toBe(200);

    expect(sendMock.mock.calls.map(([m]) => m.recipient)).toEqual(["841234567", "861234567"]);
    const rows = prismaMock.sentMessage.create.mock.calls.map(([c]) => c.data);
    expect(rows).toEqual([
      expect.objectContaining({ recipient: "841234567", status: "FAILED" }),
      expect.objectContaining({ recipient: "861234567", status: "SENT", messageId: "wamid.2" }),
    ]);
    expect(rows[0].createdAt).toBeInstanceOf(Date);
    expect(rows[0].createdAt).toEqual(rows[1].createdAt);
  });

  it("fails when neither number goes through", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ secondPhone: "861234567" }));
    sendMock.mockResolvedValue({ success: false });

    expect((await send({ channel: "WHATSAPP" })).status).toBe(502);
    expect(prismaMock.sentMessage.create).toHaveBeenCalledTimes(2);
  });

  it("resends the invitation, with its image, to a guest already reached when asked to", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.sentMessage.count.mockResolvedValue(3);

    const res = await send({ channel: "WHATSAPP", resendInvite: true });

    expect(res.status).toBe(200);
    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({
      template: expect.objectContaining({ name: "vitana_convite_casamento" }),
      headerImage: expect.objectContaining({ data: Buffer.from("banner") }),
    }));
  });

  it("sends the gift-list template when asked, naming the shop", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "CONFIRMED" }, { registryStore: "CASA DAS LOIÇAS", showRegistry: true }));

    const res = await send({ channel: "WHATSAPP", kind: "registry" });

    expect(res.status).toBe(200);
    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({
      template: expect.objectContaining({ name: "vitana_lista_presentes", params: expect.objectContaining({ loja: "CASA DAS LOIÇAS" }) }),
      headerImage: null,
    }));
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith({ data: expect.objectContaining({ status: "SENT", message: expect.stringContaining("CASA DAS LOIÇAS") }) });
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { registryNotifiedAt: expect.any(Date) } });
  });

  it("refuses the gift list without a shop, before the invitation, or to a guest who declined", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "CONFIRMED" }));
    expect((await send({ channel: "WHATSAPP", kind: "registry" })).status).toBe(400);

    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { registryStore: "CASA DAS LOIÇAS", showRegistry: true }));
    prismaMock.sentMessage.count.mockResolvedValue(0);
    expect((await send({ channel: "WHATSAPP", kind: "registry" })).status).toBe(400);

    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "DECLINED" }, { registryStore: "CASA DAS LOIÇAS", showRegistry: true }));
    expect((await send({ channel: "WHATSAPP", kind: "registry" })).status).toBe(400);

    expect(sendMock).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).not.toHaveBeenCalled();
  });

  it("refuses the gift list while the invitation hides it: switched off, or before its reveal date", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "CONFIRMED" }, { registryStore: "CASA DAS LOIÇAS", showRegistry: false }));
    expect((await send({ channel: "WHATSAPP", kind: "registry" })).status).toBe(400);

    const later = new Date(Date.now() + 7 * 24 * 3600 * 1000);
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "CONFIRMED" }, { registryStore: "CASA DAS LOIÇAS", showRegistry: true, registryRevealDate: later }));
    const res = await send({ channel: "WHATSAPP", kind: "registry" });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/só aparece no convite a partir de/);

    expect(sendMock).not.toHaveBeenCalled();
  });

  it("sends the gift list to a guest already reached who hasn't answered", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { registryStore: "CASA DAS LOIÇAS", showRegistry: true }));
    prismaMock.sentMessage.count.mockResolvedValue(1);
    expect((await send({ channel: "WHATSAPP", kind: "registry" })).status).toBe(200);
    expect(prismaMock.sentMessage.count).toHaveBeenCalledWith({ where: { guestId: "g1", status: { not: "FAILED" } } });
    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ template: expect.objectContaining({ name: "vitana_lista_presentes" }) }));
  });

  it("sends the thank-you to a confirmed guest from the wedding day on, and marks them thanked", async () => {
    const yesterday = new Date(Date.now() - 24 * 3600 * 1000);
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "CONFIRMED", name: "Felix" }, { eventDate: yesterday }));

    const res = await send({ channel: "WHATSAPP", kind: "thank-you" });

    expect(res.status).toBe(200);
    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({
      template: expect.objectContaining({ name: "vitana_agradecimento" }),
      headerImage: null,
    }));
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith({ data: expect.objectContaining({ status: "SENT", messageId: "wamid.1" }) });
    expect(prismaMock.guest.update).toHaveBeenCalledWith({ where: { id: "g1" }, data: { thankYouNotifiedAt: expect.any(Date) } });
  });

  it("refuses the thank-you before the wedding, without a date, to a guest who didn't confirm, or twice", async () => {
    const tomorrow = new Date(Date.now() + 2 * 24 * 3600 * 1000);
    const yesterday = new Date(Date.now() - 24 * 3600 * 1000);
    const cases: [object, object][] = [
      [{ status: "CONFIRMED" }, { eventDate: tomorrow }],
      [{ status: "CONFIRMED" }, { eventDate: null }],
      [{ status: "PENDING" }, { eventDate: yesterday }],
      [{ status: "DECLINED" }, { eventDate: yesterday }],
      [{ status: "CONFIRMED", thankYouNotifiedAt: yesterday }, { eventDate: yesterday }],
    ];
    for (const [g, i] of cases) {
      prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation(g, i));
      expect((await send({ channel: "WHATSAPP", kind: "thank-you" })).status).toBe(400);
    }
    expect(sendMock).not.toHaveBeenCalled();
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("doesn't mark the guest thanked when the thank-you fails, so it can be retried", async () => {
    sendMock.mockResolvedValue({ success: false });
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "CONFIRMED" }, { eventDate: new Date(Date.now() - 24 * 3600 * 1000) }));
    expect((await send({ channel: "WHATSAPP", kind: "thank-you" })).status).toBe(502);
    expect(prismaMock.guest.update).not.toHaveBeenCalled();
  });

  it("refuses to resend the invitation to a guest who already answered", async () => {
    for (const status of ["CONFIRMED", "DECLINED"]) {
      prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status }));
      const res = await send({ channel: "WHATSAPP", resendInvite: true });
      expect(res.status).toBe(400);
    }
    expect(sendMock).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).not.toHaveBeenCalled();
  });

  it("sends the reminder template to a guest already reached who hasn't answered", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.sentMessage.count.mockResolvedValue(1);

    await send();

    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ template: expect.objectContaining({ name: "vitana_lembrete_convite" }), headerImage: null }));
    expect(renderInviteHeaderMock).not.toHaveBeenCalled();
  });

  it("sends the day's details to a guest who confirmed", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "CONFIRMED" }));

    await send();

    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ template: expect.objectContaining({ name: "vitana_informacao_convidado" }) }));
  });

  it("refuses a guest who declined: there's no template for them", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "DECLINED" }));

    expect((await send()).status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("returns 502 and logs a FAILED message when the send fails", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    sendMock.mockResolvedValue({ success: false });

    expect((await send()).status).toBe(502);
    expect(prismaMock.sentMessage.create).toHaveBeenCalledTimes(1);
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "FAILED" }) }));
  });

  it("fails rather than sending the invitation without its image", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    renderInviteHeaderMock.mockRejectedValue(new Error("no fonts"));

    expect((await send()).status).toBe(502);
    expect(sendMock).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ status: "FAILED" }) }));
  });

  it("logs a MANUAL channel entry (sent by hand) with its text, without dispatching anything", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());

    const res = await send({ channel: "MANUAL", message: "hi" });

    expect(res.status).toBe(200);
    expect(sendMock).not.toHaveBeenCalled();
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ channel: "MANUAL", status: "SENT", message: "hi" }) })
    );
  });

  it("falls back to 'n/a' for the recipient when the guest has no phone", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ phone: null }));
    await send({ channel: "MANUAL" });
    expect(prismaMock.sentMessage.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ recipient: "n/a" }) })
    );
  });

  it("returns 500 on a database error", async () => {
    prismaMock.guest.findUnique.mockRejectedValue(new Error("db down"));
    expect((await send()).status).toBe(500);
  });
});

describe("POST /api/guests/[id]/notify without a plan (shared app)", () => {
  beforeEach(() => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.user.findUnique.mockResolvedValue({ plan: null } as never);
  });

  it("refuses to WhatsApp a guest, saying a plan is needed", async () => {
    const res = await send({ channel: "WHATSAPP" });
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: "PLAN_REQUIRED" });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("still records a message the owner sent by hand", async () => {
    prismaMock.guest.update.mockResolvedValue({} as never);
    expect((await send({ channel: "MANUAL", message: "Olá" })).status).toBe(200);
  });
});
