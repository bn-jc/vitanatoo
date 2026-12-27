import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/whatsapp", () => ({ sendWhatsAppTemplate: vi.fn() }));

import { guestPhones, guestPhonesLabel, normalizeGuestPhones } from "./guest-phones";
import { lastSendStatus, sentMessageRows } from "./whatsapp-guest-send";

describe("guest phones", () => {
  it("lists the main number first, without blanks or repeats", () => {
    expect(guestPhones({ phone: "841234567", secondPhone: "861234567" })).toEqual(["841234567", "861234567"]);
    expect(guestPhones({ phone: "841234567", secondPhone: "841234567" })).toEqual(["841234567"]);
    expect(guestPhones({ phone: null, secondPhone: " " })).toEqual([]);
    expect(guestPhonesLabel({ phone: "841234567", secondPhone: "861234567" })).toBe("841234567 · 861234567");
  });

  it("makes a second number on its own the main one", () => {
    expect(normalizeGuestPhones(null, "861234567")).toEqual({ phone: "861234567", secondPhone: null });
    expect(normalizeGuestPhones("841234567", "841234567")).toEqual({ phone: "841234567", secondPhone: null });
  });
});

describe("lastSendStatus", () => {
  const now = new Date("2026-06-15T09:00:00.500Z");
  const before = new Date("2026-06-14T09:00:00Z");

  it("counts the guest as reached when either number got the last message", () => {
    expect(lastSendStatus([{ status: "FAILED", createdAt: now }, { status: "SENT", createdAt: now }])).toBe("SENT");
    expect(lastSendStatus([{ status: "FAILED", createdAt: now }, { status: "FAILED", createdAt: now }])).toBe("FAILED");
  });

  it("doesn't let an earlier message hide a failed one", () => {
    expect(lastSendStatus([{ status: "FAILED", createdAt: now }, { status: "SENT", createdAt: before }])).toBe("FAILED");
    expect(lastSendStatus([])).toBeNull();
  });

  it("gives the rows of one message the same time", () => {
    const rows = sentMessageRows({ guestId: "g1", invitationId: "i1", message: "Olá", sends: [{ recipient: "a", success: false }, { recipient: "b", success: true, messageId: "w" }] });
    expect(rows.map((r) => r.status)).toEqual(["FAILED", "SENT"]);
    expect(rows[0].createdAt).toEqual(rows[1].createdAt);
  });
});
