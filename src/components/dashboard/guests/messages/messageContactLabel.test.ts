import { describe, it, expect } from "vitest";
import { getLastContactLabel, getAutoReminderLabel, getAutoThankYouLabel } from "./messageContactLabel";
import type { Guest } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

describe("getLastContactLabel", () => {
  it("returns 'Nunca contactado' when there's no message history", () => {
    expect(getLastContactLabel(makeGuest())).toEqual({ text: "Nunca contactado", tone: "none" });
  });

  it("labels a successful send with channel and date", () => {
    const guest = makeGuest({ lastMessageChannel: "WHATSAPP", lastMessageStatus: "SENT", lastMessageAt: "2026-03-05T10:00:00Z" });
    const result = getLastContactLabel(guest);
    expect(result.tone).toBe("ok");
    expect(result.text).toContain("WhatsApp");
  });

  it("labels a failed send distinctly", () => {
    const guest = makeGuest({ lastMessageChannel: "WHATSAPP", lastMessageStatus: "FAILED", lastMessageAt: "2026-03-05T10:00:00Z" });
    const result = getLastContactLabel(guest);
    expect(result.tone).toBe("failed");
    expect(result.text).toContain("falhou");
  });

  it("labels a manual mark distinctly from WhatsApp", () => {
    const guest = makeGuest({ lastMessageChannel: "MANUAL", lastMessageStatus: "SENT", lastMessageAt: "2026-03-05T10:00:00Z" });
    expect(getLastContactLabel(guest).text).toContain("Manual");
  });
});

describe("getAutoReminderLabel", () => {
  it("is null for a guest the automatic reminder never reached", () => {
    expect(getAutoReminderLabel(makeGuest())).toBeNull();
    expect(getAutoReminderLabel(makeGuest({ rsvpReminderNotifiedAt: null }))).toBeNull();
  });

  it("labels a guest the automatic reminder already WhatsApped", () => {
    expect(getAutoReminderLabel(makeGuest({ rsvpReminderNotifiedAt: "2026-03-05T10:00:00Z" }))).toBe("⏰ Lembrete automático · 05/03");
  });
});

describe("getAutoThankYouLabel", () => {
  it("is null for a guest the automatic thank-you never reached", () => {
    expect(getAutoThankYouLabel(makeGuest())).toBeNull();
  });

  it("labels a guest the automatic thank-you already WhatsApped", () => {
    expect(getAutoThankYouLabel(makeGuest({ thankYouNotifiedAt: "2026-06-21T10:00:00Z" }))).toBe("💛 Agradecimento automático · 21/06");
  });
});
