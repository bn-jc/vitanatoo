import { existsSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { DEMO_ART, DEMO_INVITATIONS, demoRsvpGuest, getDemoMessages } from "./demo-invitations";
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
