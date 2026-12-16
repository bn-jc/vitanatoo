import { describe, it, expect } from "vitest";
import type { Guest, Invitation } from "@/lib/invitations";
import { birthdayMessageText, guestMessageText } from "./messageTemplates";

const inv = {
  id: "inv_1",
  type: "birthday",
  honoreeName: "Ayla",
  honoreePronoun: "ela",
  honoreeAge: 1,
  hostsLine: "Os pais da Ayla",
  slug: "ayla",
  eventDate: "2026-12-18T00:00:00.000Z",
  rsvpDeadlineDate: "2026-12-16T00:00:00.000Z",
  location: "Casa da Avó",
  brideName: "",
  groomName: "",
} as unknown as Invitation;

function guest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", invitationId: "inv_1", name: "Rui", slug: "rui-abc", status: "PENDING", count: 2, createdAt: "", ...overrides } as Guest;
}

const link = "https://x.vitana.rsvp/ayla/rui-abc";

describe("birthdayMessageText", () => {
  it("invites a guest who hasn't been reached, signed by the hosts", () => {
    const text = birthdayMessageText(inv, guest(), { tableName: null, inviteLink: link });
    expect(text).toContain("Olá Rui!");
    expect(text).toContain("festa de aniversário da Ayla (1 ano)");
    expect(text).toContain("em Casa da Avó");
    expect(text).toContain("válido para 2 pessoas");
    expect(text).toContain(link);
    expect(text.endsWith("Os pais da Ayla")).toBe(true);
    expect(text).not.toMatch(/casamento|noivos/i);
  });

  it("reminds a guest already reached who hasn't answered", () => {
    const text = birthdayMessageText(inv, guest({ lastMessageStatus: "SENT" }), { tableName: null, inviteLink: link });
    expect(text).toContain("Ainda não recebemos a sua resposta");
    expect(text).toContain(link);
  });

  it("thanks a guest who confirmed, with their table once revealed", () => {
    const text = birthdayMessageText(inv, guest({ status: "CONFIRMED" }), { tableName: "Mesa 2", inviteLink: link });
    expect(text).toContain("Obrigado por confirmar");
    expect(text).toContain("A sua mesa: Mesa 2.");
  });

  it("has nothing for a guest who declined", () => {
    expect(birthdayMessageText(inv, guest({ status: "DECLINED" }), { tableName: null, inviteLink: link })).toBe("");
  });

  it("is what guestMessageText gives a birthday, never the wedding template", () => {
    const text = guestMessageText(inv, guest(), { tables: [], origin: "https://x.vitana.rsvp" });
    expect(text).toContain("festa de aniversário da Ayla");
    expect(text).toContain("https://x.vitana.rsvp/ayla/rui-abc");
    expect(text).not.toMatch(/casamento/i);
  });
});
