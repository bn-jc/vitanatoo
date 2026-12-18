import { describe, it, expect } from "vitest";
import { eventPathSegment, guestPath, handleProblem } from "./customer-handle";

describe("customer handle", () => {
  it("accepts a plain lowercase name", () => {
    expect(handleProblem("ayla")).toBeNull();
    expect(handleProblem("luy-e-ben")).toBeNull();
  });
  it("refuses app paths, demo names and anything that isn't a clean slug", () => {
    for (const bad of ["dashboard", "api", "login", "demos", "demo-marfim", "demo", "Ayla", "ayla silva", "a", "-ayla", "ayla-", "ánia"]) {
      expect(handleProblem(bad), bad).not.toBeNull();
    }
  });
  it("prefixes links with the handle only when there is one", () => {
    expect(guestPath({ slug: "aniversario-da-ayla", ownerHandle: "ayla" }, "rui-abc")).toBe("/ayla/aniversario-da-ayla/rui-abc");
    expect(guestPath({ slug: "sabado", ownerHandle: null }, "rui-abc")).toBe("/sabado/rui-abc");
    expect(eventPathSegment({ slug: "sabado" })).toBe("sabado");
  });
});

describe("links that leave the app carry the customer", () => {
  it("in the WhatsApp 'Ver convite' button and the hand-sent text", async () => {
    const { inviteTemplate } = await import("./whatsapp-templates");
    const { guestMessageText } = await import("./guests/messageTemplates");
    const inv = { slug: "aniversario-da-ayla", ownerHandle: "ayla", type: "birthday", honoreeName: "Ayla", honoreePronoun: "ela", eventDate: "2026-12-20T00:00:00.000Z", programItems: [] };
    const guest = { id: "g1", name: "Rui", slug: "rui-abc", count: 1 };
    expect(inviteTemplate(inv, guest, "x").urlSuffix).toBe("ayla/aniversario-da-ayla/rui-abc");
    const text = guestMessageText(inv as never, { ...guest, status: "PENDING", invitationId: "i" } as never, { tables: [], origin: "https://vitana.rsvp" });
    expect(text).toContain("https://vitana.rsvp/ayla/aniversario-da-ayla/rui-abc");
  });
});
