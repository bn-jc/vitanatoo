import { describe, it, expect } from "vitest";
import { getLastContactLabel } from "./messageContactLabel";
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

  it("labels a manual mark distinctly from WhatsApp/SMS", () => {
    const guest = makeGuest({ lastMessageChannel: "MANUAL", lastMessageStatus: "SENT", lastMessageAt: "2026-03-05T10:00:00Z" });
    expect(getLastContactLabel(guest).text).toContain("Manual");
  });
});
