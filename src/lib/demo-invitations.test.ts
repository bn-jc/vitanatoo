import { existsSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { DEMO_ART, DEMO_INVITATIONS, demoRsvpGuest, getDemoInvitation, getDemoMessages } from "./demo-invitations";
import { isMarketingPath } from "./instance-routes";
import type { Invitation } from "./invitations";

describe("demoRsvpGuest", () => {
  it("gives the marfim demo a party to show 'Quantos vêm?' and the companion names", () => {
    const guest = demoRsvpGuest(DEMO_INVITATIONS["demo-marfim"]);
    expect(guest).toMatchObject({ count: 3, status: "PENDING" });
  });

  it("gives none to a demo without those settings, or to a real invitation", () => {
    const plain = Object.values(DEMO_INVITATIONS).find((inv) => !inv.askAttendingCount && !inv.askCompanionNames)!;
    expect(demoRsvpGuest(plain)).toBeNull();
    expect(demoRsvpGuest({ id: "real-inv", askAttendingCount: true } as Invitation)).toBeNull();
  });
});

describe("getDemoInvitation", () => {
  const DAY = 24 * 60 * 60 * 1000;

  it("leaves a date still well ahead alone", () => {
    expect(getDemoInvitation("demo-mpingo", new Date("2027-01-02T12:00:00Z"))).toBe(DEMO_INVITATIONS["demo-mpingo"]);
  });

  it.each(["2027-02-14T00:00:00Z", "2028-01-20T00:00:00Z", "2031-06-15T00:00:00Z"])("keeps every demo ahead, on its own day of the week, on %s", (today) => {
    const now = new Date(today);
    for (const [slug, demo] of Object.entries(DEMO_INVITATIONS)) {
      const date = new Date(getDemoInvitation(slug, now)!.eventDate!);
      const ahead = (date.getTime() - now.getTime()) / DAY;
      expect(ahead, slug).toBeGreaterThanOrEqual(30);
      if (date.toISOString() !== demo.eventDate) expect(ahead, slug).toBeLessThan(30 + 364);
      expect(date.getUTCDay(), slug).toBe(new Date(demo.eventDate!).getUTCDay());
    }
  });

  it("moves the RSVP deadline with the party", () => {
    const moved = getDemoInvitation("demo-princesa", new Date("2027-04-01T00:00:00Z"))!;
    expect([moved.eventDate, moved.rsvpDeadlineDate]).toEqual(["2028-03-18T13:00:00.000Z", "2028-03-04T00:00:00.000Z"]);
  });

  it("is null for anything that isn't a demo", () => {
    expect(getDemoInvitation("sabado")).toBeNull();
    expect(getDemoInvitation("toString")).toBeNull();
  });
});

describe("demo-princesa", () => {
  const inv = DEMO_INVITATIONS["demo-princesa"];

  it("shows only the app's own drawings, which exist and load on the brand site too", () => {
    const images = [inv.splashImage, inv.closingImage, ...(inv.galleryImages ?? []).map((g) => g.url)];
    expect(images).toHaveLength(5);
    for (const src of images) {
      expect(src).toMatch(new RegExp(`^${DEMO_ART}/`));
      expect(existsSync(`public${src}`)).toBe(true);
      expect(isMarketingPath(src!)).toBe(true);
    }
  });

  it("has birthday messages on its mural, not a couple's", () => {
    expect(getDemoMessages("demo-princesa").map((m) => m.content).join()).not.toContain("casal");
    expect(getDemoMessages("demo-mpingo")[0].content).toContain("casal");
  });
});
