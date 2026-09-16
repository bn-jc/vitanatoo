import { describe, it, expect } from "vitest";
import {
  getGuestMessageBucket,
  resolveTemplateForGuest,
  getTemplateChipInfo,
  pluralizeGreeting,
} from "./messageTemplates";
import type { Guest } from "@/lib/invitations";

const templates = {
  waTemplate: "WA",
  nudgeTemplate: "NUDGE",
  infoTemplate: "INFO",
};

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

describe("resolveTemplateForGuest", () => {
  it("uses waTemplate for a never-contacted pending guest", () => {
    expect(resolveTemplateForGuest(makeGuest(), templates)).toBe("WA");
  });

  it("uses nudgeTemplate for a pending guest already contacted", () => {
    const guest = makeGuest({ lastMessageStatus: "SENT" });
    expect(resolveTemplateForGuest(guest, templates)).toBe("NUDGE");
  });

  it("uses infoTemplate for a confirmed guest", () => {
    const guest = makeGuest({ status: "CONFIRMED" });
    expect(resolveTemplateForGuest(guest, templates)).toBe("INFO");
  });

  describe("retrying a failed send", () => {
    it("uses infoTemplate when the failed guest is confirmed", () => {
      const guest = makeGuest({ status: "CONFIRMED", lastMessageStatus: "FAILED" });
      expect(resolveTemplateForGuest(guest, templates)).toBe("INFO");
    });

    it("uses nudgeTemplate when the failed guest was previously contacted", () => {
      const guest = makeGuest({ status: "PENDING", lastMessageStatus: "FAILED", lastMessageChannel: "WHATSAPP" });
      expect(resolveTemplateForGuest(guest, templates)).toBe("NUDGE");
    });

    it("falls back to waTemplate when the failed guest was never contacted before", () => {
      const guest = makeGuest({ status: "PENDING", lastMessageStatus: "FAILED", lastMessageChannel: null });
      expect(resolveTemplateForGuest(guest, templates)).toBe("WA");
    });
  });
});

describe("pluralizeGreeting", () => {
  it("leaves a single-guest message untouched", () => {
    expect(pluralizeGreeting("Querido(a) *Ana*, vem!", 1)).toBe("Querido(a) *Ana*, vem!");
  });

  it("leaves a message untouched when guestCount is missing", () => {
    expect(pluralizeGreeting("Querido(a) *Ana*, vem!")).toBe("Querido(a) *Ana*, vem!");
  });

  it("pluralizes 'Querido(a)' when the invite covers more than one guest", () => {
    expect(pluralizeGreeting("Querido(a) *Ana*, vem!", 3)).toBe("Queridos(as) *Ana*, vem!");
  });

  it("pluralizes other honorifics too (Estimado(a), Prezado(a), Caro(a))", () => {
    expect(pluralizeGreeting("Estimado(a) *Ana*", 2)).toBe("Estimados(as) *Ana*");
    expect(pluralizeGreeting("Prezado(a) *Ana*", 2)).toBe("Prezados(as) *Ana*");
    expect(pluralizeGreeting("Caro(a) *Ana*", 2)).toBe("Caros(as) *Ana*");
  });

  it("leaves invariant interjections like 'Olá'/'Oi' unchanged", () => {
    expect(pluralizeGreeting("Olá *Ana*! Oi!", 2)).toBe("Olá *Ana*! Oi!");
  });
});

describe("getTemplateChipInfo", () => {
  it("labels a nudge-bucket guest as a reminder", () => {
    const guest = makeGuest({ lastMessageStatus: "SENT" });
    expect(getTemplateChipInfo(guest).label).toContain("Lembrete");
  });

  it("labels a confirmed guest as a confirmed-guest message", () => {
    const guest = makeGuest({ status: "CONFIRMED" });
    expect(getTemplateChipInfo(guest).label).toContain("Confirmados");
  });

  it("labels a never-contacted pending guest as the initial invite", () => {
    expect(getTemplateChipInfo(makeGuest()).label).toContain("Convite Inicial");
  });
});
