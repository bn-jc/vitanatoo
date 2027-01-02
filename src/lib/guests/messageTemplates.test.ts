import { describe, it, expect } from "vitest";
import {
  getBulkSkipReason,
  planBulkSend,
  getGuestMessageBucket,
  guestMessageText,
  forSendingByHand,
} from "./messageTemplates";
import type { Guest, Invitation } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return {
    id: "g1",
    name: "Ana",
    status: "PENDING",
    count: 1,
    invitationId: "inv1",
    lastMessageStatus: null,
    lastMessageChannel: null,
    ...overrides,
  } as Guest;
}

describe("getGuestMessageBucket", () => {
  it("buckets a never-contacted pending guest as NOT_SENT", () => {
    expect(getGuestMessageBucket(makeGuest())).toBe("NOT_SENT");
  });

  it("buckets a pending guest with a successful send as NUDGE", () => {
    const guest = makeGuest({ lastMessageStatus: "SENT" });
    expect(getGuestMessageBucket(guest)).toBe("NUDGE");
  });

  it("buckets a confirmed guest as CONFIRMED", () => {
    const guest = makeGuest({ status: "CONFIRMED" });
    expect(getGuestMessageBucket(guest)).toBe("CONFIRMED");
  });

  it("buckets any guest whose latest attempt failed as FAILED, even if confirmed", () => {
    const guest = makeGuest({ status: "CONFIRMED", lastMessageStatus: "FAILED" });
    expect(getGuestMessageBucket(guest)).toBe("FAILED");
  });

  it("buckets a declined guest outside the quick filters", () => {
    const guest = makeGuest({ status: "DECLINED" });
    expect(getGuestMessageBucket(guest)).toBe("ALL");
  });
});

describe("guestMessageText", () => {
  const inv = {
    slug: "sabado",
    groomName: "Benjamim",
    brideName: "Luísa",
    nameOrder: "bride-first",
    eventDate: "2026-11-28T00:00:00.000Z",
    showSeating: true,
    programItems: [],
  } as unknown as Invitation;
  const tables = [{ id: "t1", name: "Citrino" }];
  const text = (overrides: Partial<Guest>) => guestMessageText(inv, makeGuest({ name: "Felix", slug: "felix", ...overrides }), { tables, origin: "https://luyben.vitana.rsvp" });

  it("is the approved invitation for a guest never reached, with their link", () => {
    expect(text({})).toContain("Luísa & Benjamim têm a honra de o(a) convidar");
    expect(text({})).toContain("https://luyben.vitana.rsvp/sabado/felix");
  });

  it("is the reminder once reached, and stays the invitation after a failed first send", () => {
    expect(text({ lastMessageStatus: "SENT" })).toContain("Ainda não recebemos a sua resposta");
    expect(text({ lastMessageStatus: "FAILED", lastMessageChannel: "WHATSAPP" })).toContain("têm a honra");
  });

  it("is still the reminder when the invitation went out and a later message failed", () => {
    expect(text({ lastMessageStatus: "FAILED", lastMessageChannel: "WHATSAPP", everReached: true })).toContain("Ainda não recebemos a sua resposta");
  });

  it("is the day's details for a guest who confirmed, with their table once revealed", () => {
    expect(text({ status: "CONFIRMED", tableId: "t1" })).toContain("A sua mesa: Citrino");
    expect(text({ status: "CONFIRMED" })).toContain("A sua mesa: será revelada em breve");
  });

  it("is empty for a guest who declined", () => {
    expect(text({ status: "DECLINED" })).toBe("");
  });
});

describe("the invitation sent by hand", () => {
  const link = "https://vitana.rsvp/ana/festa/rui";
  const wedding = {
    ownerHandle: "ana", slug: "festa", groomName: "Amílcar", brideName: "Lurdes", eventDate: "2030-09-04T00:00:00.000Z",
    programItems: [
      { id: "1", time: "10:00", title: "Cerimónia Religiosa", location: "Salão Nobre, Maputo" },
      { id: "2", time: "14:00", title: "Copo de Água", location: "Salão Nobre, Maputo", map: "https://maps.app.goo.gl/x" },
    ],
  } as unknown as Invitation;
  const text = (inv: Invitation) => guestMessageText(inv, makeGuest({ name: "Rui", slug: "rui" }), { tables: [], origin: "https://vitana.rsvp" });

  it("has one link, the guest's own, so that's the one WhatsApp previews", () => {
    expect(text(wedding).match(/https?:\/\/\S+/g)).toEqual([link]);
    expect(text(wedding)).toContain("Programa do dia:\n– 10:00 · Cerimónia Religiosa\n– 14:00 · Copo de Água\n\nLocal: Salão Nobre, Maputo\n\nAgradecemos");
    expect(text({ ...wedding, type: "birthday", honoreeName: "Ayla" } as Invitation).match(/https?:\/\/\S+/g)).toEqual([link]);
  });

  it("gives each moment its place when they differ", () => {
    const [first, second] = wedding.programItems!;
    const out = text({ ...wedding, programItems: [{ ...first, location: "Igreja da Polana" }, second] });
    expect(out).toContain("– 10:00 · Cerimónia Religiosa, Igreja da Polana\n– 14:00 · Copo de Água, Salão Nobre, Maputo\n\nAgradecemos");
  });

  it("says nothing of a programme there isn't", () => {
    expect(text({ ...wedding, programItems: [], location: "" })).toContain("para 1 pessoa.\n\nAgradecemos");
    expect(text({ ...wedding, showProgram: false, location: "Salão Nobre" } as Invitation)).toContain("para 1 pessoa.\n\nLocal: Salão Nobre\n\nAgradecemos");
  });
});

describe("getBulkSkipReason", () => {
  const now = new Date("2026-06-15T09:00:00Z");

  it("skips a guest who declined", () => {
    expect(getBulkSkipReason(makeGuest({ status: "DECLINED" }), now)).toBe("declined");
  });

  it("skips a guest already thanked", () => {
    expect(getBulkSkipReason(makeGuest({ status: "CONFIRMED", thankYouNotifiedAt: "2026-06-10T08:00:00Z" }), now)).toBe("thank-you");
  });

  it("skips a pending guest messaged in the last days, by the automatic reminder or by hand", () => {
    expect(getBulkSkipReason(makeGuest({ rsvpReminderNotifiedAt: "2026-06-14T08:00:00Z" }), now)).toBe("recent");
    expect(getBulkSkipReason(makeGuest({ lastMessageStatus: "SENT", lastMessageAt: "2026-06-14T08:00:00Z" }), now)).toBe("recent");
  });

  it("leaves everyone else alone", () => {
    expect(getBulkSkipReason(makeGuest(), now)).toBeNull();
    expect(getBulkSkipReason(makeGuest({ rsvpReminderNotifiedAt: "2026-06-01T08:00:00Z" }), now)).toBeNull();
    expect(getBulkSkipReason(makeGuest({ lastMessageStatus: "SENT", lastMessageAt: "2026-06-01T08:00:00Z" }), now)).toBeNull();
    // A failed send reached nobody, and a confirmed guest isn't getting a reminder.
    expect(getBulkSkipReason(makeGuest({ lastMessageStatus: "FAILED", lastMessageAt: "2026-06-14T08:00:00Z" }), now)).toBeNull();
    expect(getBulkSkipReason(makeGuest({ status: "CONFIRMED", lastMessageStatus: "SENT", lastMessageAt: "2026-06-14T08:00:00Z" }), now)).toBeNull();
  });
});

describe("planBulkSend", () => {
  const now = new Date("2026-06-15T09:00:00Z");

  it("says who stays out and why", () => {
    const { toSend, leftOut } = planBulkSend([
      makeGuest({ id: "ok", phone: "841111111" }),
      makeGuest({ id: "no-phone" }),
      makeGuest({ id: "declined", phone: "842222222", status: "DECLINED" }),
      makeGuest({ id: "recent", phone: "843333333", lastMessageStatus: "SENT", lastMessageAt: "2026-06-14T08:00:00Z" }),
    ], now);
    expect(toSend.map((g) => g.id)).toEqual(["ok"]);
    expect(leftOut).toBe("Ficam de fora: 1 sem número de telemóvel; 1 que recusou; e 1 sem resposta, contactado nos últimos 3 dias.");
  });

  it("says nothing when everyone is included", () => {
    expect(planBulkSend([makeGuest({ phone: "841111111" })], now).leftOut).toBe("");
  });
});

describe("forSendingByHand", () => {
  const link = "https://ayla.vitana.rsvp/aniversario-da-ayla/rui";
  it("puts the guest's link where the template points at buttons", () => {
    const out = forSendingByHand("Agradecemos que confirme a sua presença até 19 de dezembro, através dos botões abaixo.\n\nCom carinho.", link);
    expect(out).toBe(`Agradecemos que confirme a sua presença até 19 de dezembro, no seu convite:\n${link}\n\nCom carinho.`);
    expect(forSendingByHand("Todos os detalhes encontram-se no seu convite, disponível no botão abaixo.", link)).toBe(`Todos os detalhes encontram-se no seu convite:\n${link}`);
  });
  it("adds the link at the end when the template has no button to replace, and never twice", () => {
    expect(forSendingByHand("Olá.", link)).toBe(`Olá.\n\nO seu convite: ${link}`);
    expect(forSendingByHand(`Veja ${link}`, link)).toBe(`Veja ${link}`);
  });
});

describe("guestMessageText for a birthday", () => {
  const inv = {
    type: "birthday", slug: "aniversario-da-ayla", honoreeName: "Ayla", honoreePronoun: "ela", honoreeAge: 1,
    brideName: "", groomName: "", eventDate: "2026-12-20T00:00:00.000Z", rsvpDeadlineDate: "2026-12-19T00:00:00.000Z",
    programItems: [{ id: "1", time: "15:00", title: "Festa", location: "Jardim" }],
  } as unknown as Invitation;
  const text = (overrides: Partial<Guest>) => guestMessageText(inv, makeGuest({ name: "Rui", slug: "rui", ...overrides }), { tables: [], origin: "https://ayla.vitana.rsvp" });

  it("is the birthday invitation, with the guest's link and no buttons", () => {
    expect(text({})).toContain("Os familiares da Ayla têm o prazer de o(a) convidar para o 1.º aniversário da Ayla");
    expect(text({})).toContain("no seu convite:\nhttps://ayla.vitana.rsvp/aniversario-da-ayla/rui");
    expect(text({})).not.toMatch(/botõ|botão/);
  });
  it("is the birthday reminder once reached", () => {
    expect(text({ lastMessageStatus: "SENT" })).toContain("Ainda não recebemos a sua resposta ao convite da família da Ayla para o 1.º aniversário da Ayla");
    expect(text({ lastMessageStatus: "SENT" })).toContain("https://ayla.vitana.rsvp/aniversario-da-ayla/rui");
  });
});
