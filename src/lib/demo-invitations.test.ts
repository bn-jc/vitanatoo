import { describe, it, expect } from "vitest";
import { DEMO_INVITATIONS, demoRsvpGuest } from "./demo-invitations";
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
