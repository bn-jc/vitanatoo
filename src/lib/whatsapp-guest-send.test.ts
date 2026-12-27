import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/whatsapp", () => ({ sendWhatsAppTemplate: vi.fn() }));

import { displayPhone, guestPhones, normalizeGuestPhones, unreachedPhones } from "./guest-phones";
import { lastSend, sentMessageRows } from "./whatsapp-guest-send";

describe("guest phones", () => {
  it("lists the main number first, without blanks or repeats", () => {
    expect(guestPhones({ phone: "841234567", secondPhone: "861234567" })).toEqual(["841234567", "861234567"]);
    expect(guestPhones({ phone: "841234567", secondPhone: "841234567" })).toEqual(["841234567"]);
    expect(guestPhones({ phone: null, secondPhone: " " })).toEqual([]);
    expect(displayPhone("841234567")).toBe("84 123 4567");
    expect(displayPhone("+351912345678")).toBe("+351912345678");
  });

  it("makes a second number on its own the main one", () => {
    expect(normalizeGuestPhones(null, "861234567")).toEqual({ phone: "861234567", secondPhone: null });
    expect(normalizeGuestPhones("841234567", "841234567")).toEqual({ phone: "841234567", secondPhone: null });
  });
});

describe("lastSend", () => {
  const now = new Date("2026-06-15T09:00:00.500Z");
  const before = new Date("2026-06-14T09:00:00Z");
  const row = (status: string, recipient: string, createdAt = now) => ({ status, recipient, createdAt });

  it("counts the guest as reached when either number got the last message, and says which didn't", () => {
    expect(lastSend([row("FAILED", "a"), row("SENT", "b")])).toEqual({ status: "SENT", failedPhones: ["a"] });
    expect(lastSend([row("FAILED", "a"), row("FAILED", "b")])).toEqual({ status: "FAILED", failedPhones: ["a", "b"] });
  });

  it("doesn't let an earlier message hide a failed one", () => {
    expect(lastSend([row("FAILED", "a"), row("SENT", "a", before)])).toEqual({ status: "FAILED", failedPhones: ["a"] });
    expect(lastSend([])).toEqual({ status: null, failedPhones: [] });
  });

  it("stops marking a number once it's been changed", () => {
    const guest = { phone: "841234567", secondPhone: "861234567", lastMessageStatus: "SENT" as const, lastMessageFailedPhones: ["841234567"] };
    expect(unreachedPhones(guest)).toEqual(["841234567"]);
    expect(unreachedPhones({ ...guest, phone: "851234567" })).toEqual([]);
  });

  it("gives the rows of one message the same time", () => {
    const rows = sentMessageRows({ guestId: "g1", invitationId: "i1", message: "Olá", sends: [{ recipient: "a", success: false }, { recipient: "b", success: true, messageId: "w" }] });
    expect(rows.map((r) => r.status)).toEqual(["FAILED", "SENT"]);
    expect(rows[0].createdAt).toEqual(rows[1].createdAt);
  });
});
