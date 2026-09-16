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
});

describe("buildRsvpDeclinedMessage", () => {
  it("thanks the guest and mentions the couple without sounding like a confirmation", () => {
    const msg = buildRsvpDeclinedMessage(base);
    expect(msg).toContain("Ana");
    expect(msg).toContain("João & Maria");
    expect(msg.toLowerCase()).not.toContain("confirmada");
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
