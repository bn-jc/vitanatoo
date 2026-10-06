import { describe, it, expect } from "vitest";
import {
  getAutoMessageOverlap,
  getGuestMessageBucket,
  resolveTemplateForGuest,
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
