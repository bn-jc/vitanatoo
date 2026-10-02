import { describe, it, expect } from "vitest";
import { buildRsvpConfirmedMessage, buildRsvpDeclinedMessage, buildRsvpStatusMessage } from "./rsvp-notifications";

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
