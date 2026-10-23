import { describe, it, expect } from "vitest";
import {
  getAutoMessageOverlap,
  getGuestMessageBucket,
  guestMessageText,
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

  it("is the day's details for a guest who confirmed, with their table once revealed", () => {
    expect(text({ status: "CONFIRMED", tableId: "t1" })).toContain("A sua mesa: Citrino");
    expect(text({ status: "CONFIRMED" })).toContain("A sua mesa: será revelada em breve");
  });

  it("is empty for a guest who declined", () => {
    expect(text({ status: "DECLINED" })).toBe("");
  });
});

describe("getAutoMessageOverlap", () => {
  const now = new Date("2026-06-15T09:00:00Z");
  const guest = (overrides: Record<string, unknown>) => ({ id: "g1", name: "Ana", status: "PENDING", ...overrides }) as unknown as Guest;

  it("flags a guest the automatic thank-you already reached", () => {
    expect(getAutoMessageOverlap(guest({ status: "CONFIRMED", thankYouNotifiedAt: "2026-06-10T08:00:00Z" }), now)).toBe("thank-you");
  });

  it("flags a pending guest the automatic reminder just reached", () => {
    expect(getAutoMessageOverlap(guest({ rsvpReminderNotifiedAt: "2026-06-14T08:00:00Z" }), now)).toBe("reminder");
  });

  it("leaves everyone else alone", () => {
    expect(getAutoMessageOverlap(guest({}), now)).toBeNull();
    expect(getAutoMessageOverlap(guest({ rsvpReminderNotifiedAt: "2026-06-01T08:00:00Z" }), now)).toBeNull();
  });
});
