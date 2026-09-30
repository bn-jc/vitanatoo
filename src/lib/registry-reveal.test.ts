import { describe, it, expect } from "vitest";
import { isRegistryRevealed, hideUnrevealedRegistry } from "./registry-reveal";
import type { Invitation } from "@/lib/invitations";

const now = new Date("2026-10-01T12:00:00Z");

function makeInv(registryRevealDate?: string): Invitation {
  return {
    registryRevealDate,
    registryItems: [{ id: "i1", name: "Torradeira" }],
    registryAccounts: [{ id: "a1", type: "MPESA", accountHolder: "Ana", accountNumber: "841234567" }],
  } as unknown as Invitation;
}

describe("isRegistryRevealed", () => {
  it("is revealed when no date is set", () => {
    expect(isRegistryRevealed(makeInv(), now)).toBe(true);
  });
  it("is hidden before the date and revealed from it on", () => {
    expect(isRegistryRevealed(makeInv("2026-11-05T00:00:00.000Z"), now)).toBe(false);
    expect(isRegistryRevealed(makeInv("2026-11-05T00:00:00.000Z"), new Date("2026-11-05T00:00:00Z"))).toBe(true);
  });
});

describe("hideUnrevealedRegistry", () => {
  it("strips accounts and items for guests before the reveal date", () => {
    const out = hideUnrevealedRegistry(makeInv("2026-11-05T00:00:00.000Z"), false, now);
    expect(out.registryItems).toEqual([]);
    expect(out.registryAccounts).toEqual([]);
  });
  it("keeps everything for the owner", () => {
    const inv = makeInv("2026-11-05T00:00:00.000Z");
    expect(hideUnrevealedRegistry(inv, true, now)).toBe(inv);
  });
  it("keeps everything once revealed", () => {
    const inv = makeInv("2026-09-01T00:00:00.000Z");
    expect(hideUnrevealedRegistry(inv, false, now)).toBe(inv);
  });
});
