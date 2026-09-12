import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { checkGuestLimit } from "./guest-limit";
import { makeInvitation } from "@/test/fixtures";

beforeEach(() => resetPrismaMock());

describe("checkGuestLimit", () => {
  it("returns not-allowed with a Portuguese error when the invitation doesn't exist", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(null);
    const result = await checkGuestLimit("missing-inv", 1);
    expect(result).toEqual({ allowed: false, currentTotal: 0, limit: 0, error: "Convite não encontrado." });
  });

  it("allows unlimited guests (skips the guest-count query) for a tier without a configured limit", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ tier: "tier3" }));
    const result = await checkGuestLimit("inv1", 500);
    expect(result).toEqual({ allowed: true, currentTotal: 0, limit: Infinity });
    expect(prismaMock.guest.findMany).not.toHaveBeenCalled();
  });

  it("uses the configured tier1 limit from platformConfig", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ tier: "tier1" }));
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "tier1_max_guests", value: "50" } as never);
    prismaMock.guest.findMany.mockResolvedValue([{ count: 10 } as never]);

    const result = await checkGuestLimit("inv1", 5);
    expect(result).toEqual({ allowed: true, currentTotal: 10, limit: 50 });
  });

  it("defaults the tier1 limit to 100 when no platformConfig row exists", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ tier: "tier1" }));
    prismaMock.platformConfig.findUnique.mockResolvedValue(null);
    prismaMock.guest.findMany.mockResolvedValue([]);

    const result = await checkGuestLimit("inv1", 1);
    expect(result.limit).toBe(100);
  });

  it("defaults the tier2 limit to 250 when no platformConfig row exists", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ tier: "tier2" }));
    prismaMock.platformConfig.findUnique.mockResolvedValue(null);
    prismaMock.guest.findMany.mockResolvedValue([]);

    const result = await checkGuestLimit("inv1", 1);
    expect(result.limit).toBe(250);
  });

  it("sums the count field across all other guests for currentTotal", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ tier: "tier1" }));
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "tier1_max_guests", value: "100" } as never);
    prismaMock.guest.findMany.mockResolvedValue([{ count: 2 }, { count: 3 }, { count: 1 }] as never);

    const result = await checkGuestLimit("inv1", 1);
    expect(result.currentTotal).toBe(6);
  });

  it("blocks and returns a 'Básico' (tier1) error when the new total would exceed the limit", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ tier: "tier1" }));
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "tier1_max_guests", value: "10" } as never);
    prismaMock.guest.findMany.mockResolvedValue([{ count: 8 } as never]);

    const result = await checkGuestLimit("inv1", 5);
    expect(result.allowed).toBe(false);
    expect(result.error).toContain("Básico");
    expect(result.error).toContain("10 convidados");
  });

  it("blocks and returns a 'Standard' (tier2) error when the new total would exceed the limit", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ tier: "tier2" }));
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "tier2_max_guests", value: "10" } as never);
    prismaMock.guest.findMany.mockResolvedValue([{ count: 8 } as never]);

    const result = await checkGuestLimit("inv1", 5);
    expect(result.allowed).toBe(false);
    expect(result.error).toContain("Standard");
  });

  it("excludes the given guest id from the current-total query (edit scenario)", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ tier: "tier1" }));
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "tier1_max_guests", value: "100" } as never);
    prismaMock.guest.findMany.mockResolvedValue([{ count: 4 }] as never);

    await checkGuestLimit("inv1", 4, "guest-being-edited");
    expect(prismaMock.guest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { invitationId: "inv1", NOT: { id: "guest-being-edited" } },
      })
    );
  });

  it("passes NOT: undefined when no guest is excluded", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ tier: "tier1" }));
    prismaMock.platformConfig.findUnique.mockResolvedValue({ key: "tier1_max_guests", value: "100" } as never);
    prismaMock.guest.findMany.mockResolvedValue([]);

    await checkGuestLimit("inv1", 1);
    expect(prismaMock.guest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { invitationId: "inv1", NOT: undefined } })
    );
  });
});
