import { describe, it, expect } from "vitest";
import { DEFAULT_RSVP_CONFIRMED_TEMPLATE, DEFAULT_RSVP_DECLINED_TEMPLATE, buildRsvpConfirmedMessage, buildRsvpDeclinedMessage, buildRsvpStatusMessage } from "./rsvp-notifications";

const base = {
  guestName: "Ana",
  brideName: "Maria",
  groomName: "João",
  eventDate: new Date("2026-12-25T17:00:00.000Z"),
  location: "Salão Nobre, Maputo",
};

describe("buildRsvpConfirmedMessage", () => {
  it("greets the guest by name and mentions the couple", () => {
    const msg = buildRsvpConfirmedMessage(base);
    expect(msg).toContain("Ana");
    expect(msg).toContain("João & Maria");
  });

  it("includes the event date and location when both are set", () => {
    const msg = buildRsvpConfirmedMessage(base);
    expect(msg).toContain("25 de dezembro de 2026");
    expect(msg).toContain("Salão Nobre, Maputo");
  });

  it("omits the date/location clause gracefully when neither is set", () => {
    const msg = buildRsvpConfirmedMessage({ ...base, eventDate: null, location: null });
    expect(msg).not.toContain(", no dia");
    expect(msg).not.toContain(", em ");
  });

  it("appends the program text when provided", () => {
    const programText = "🗓️ Programa do Dia\n16:00 — Cerimónia (Igreja Central)";
    const msg = buildRsvpConfirmedMessage({ ...base, programText });
    expect(msg).toContain(programText);
  });

  it("omits the program block when programText is empty or absent", () => {
    const msg = buildRsvpConfirmedMessage({ ...base, programText: "" });
    expect(msg).not.toContain("Programa do Dia");
    expect(buildRsvpConfirmedMessage(base)).not.toContain("Programa do Dia");
  });
});

describe("buildRsvpDeclinedMessage", () => {
  it("thanks the guest and mentions the couple without sounding like a confirmation", () => {
    const msg = buildRsvpDeclinedMessage(base);
    expect(msg).toContain("Ana");
    expect(msg).toContain("João & Maria");
    expect(msg.toLowerCase()).not.toContain("confirmada");
  });

  it("never includes the program, even when programText is set", () => {
    const msg = buildRsvpDeclinedMessage({ ...base, programText: "🗓️ Programa do Dia\n16:00 — Cerimónia" });
    expect(msg).not.toContain("Programa do Dia");
  });
});

describe("{{acompanhantes}} in the couple's own reply", () => {
  it("names who comes with the guest", () => {
    const message = buildRsvpConfirmedMessage({ ...base, template: "Olá {{nome}}, contamos contigo {{acompanhantes}}!", companionNames: JSON.stringify(["Rui"]) });
    expect(message).toBe("Olá Ana, contamos contigo com Rui!");
  });
});

describe("buildRsvpStatusMessage", () => {
  it("dispatches to the confirmed builder for CONFIRMED", () => {
    expect(buildRsvpStatusMessage("CONFIRMED", base)).toBe(buildRsvpConfirmedMessage(base));
  });

  it("dispatches to the declined builder for DECLINED", () => {
    expect(buildRsvpStatusMessage("DECLINED", base)).toBe(buildRsvpDeclinedMessage(base));
  });
});

describe("name order", () => {
  it("puts the bride first in both messages when the couple chose that", () => {
    const input = { ...base, nameOrder: "bride-first" };
    expect(buildRsvpConfirmedMessage(input)).toContain("*Maria & João*");
    expect(buildRsvpDeclinedMessage(input)).toContain("*Maria & João*");
  });
});

describe("custom templates", () => {
  it("fills in the placeholders of the couple's own confirmation text", () => {
    const msg = buildRsvpConfirmedMessage({ ...base, template: "Obrigado {{nome}}! Até {{data}} em {{local}}. — {{casal}}" });
    expect(msg).toBe("Obrigado Ana! Até 25 de dezembro de 2026 em Salão Nobre, Maputo. — João & Maria");
  });

  it("puts the program where {{programa}} is, and drops the gap when there is none", () => {
    const template = "Olá {{nome}}!\n\n{{programa}}\n\nBeijinhos";
    expect(buildRsvpConfirmedMessage({ ...base, template, programText: "🗓️ Programa do Dia\n16:00 — Cerimónia" }))
      .toBe("Olá Ana!\n\n🗓️ Programa do Dia\n16:00 — Cerimónia\n\nBeijinhos");
    expect(buildRsvpConfirmedMessage({ ...base, template })).toBe("Olá Ana!\n\nBeijinhos");
  });

  it("never fills in {{programa}} on a decline", () => {
    const msg = buildRsvpDeclinedMessage({ ...base, template: "Que pena, {{nome}}.\n\n{{programa}}", programText: "🗓️ Programa do Dia" });
    expect(msg).toBe("Que pena, Ana.");
  });

  it("blanks unknown placeholders", () => {
    expect(buildRsvpConfirmedMessage({ ...base, template: "Olá {{nome}}{{xyz}}!" })).toBe("Olá Ana!");
  });

  it("falls back to the built-in text when the template is null or blank", () => {
    expect(buildRsvpConfirmedMessage({ ...base, template: null })).toBe(buildRsvpConfirmedMessage(base));
    expect(buildRsvpDeclinedMessage({ ...base, template: "   " })).toBe(buildRsvpDeclinedMessage(base));
  });

  it("the editor's default text matches the built-in message when date and location are set", () => {
    const programText = "🗓️ Programa do Dia\n16:00 — Cerimónia";
    expect(buildRsvpConfirmedMessage({ ...base, programText, template: DEFAULT_RSVP_CONFIRMED_TEMPLATE }))
      .toBe(buildRsvpConfirmedMessage({ ...base, programText }));
    expect(buildRsvpDeclinedMessage({ ...base, template: DEFAULT_RSVP_DECLINED_TEMPLATE })).toBe(buildRsvpDeclinedMessage(base));
  });
});
