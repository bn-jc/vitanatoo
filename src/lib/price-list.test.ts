import { beforeEach, describe, expect, it } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";
import type { Prisma } from "@prisma/client";
import { applyPriceList } from "./price-list";
import { EVENT_PLANS, RETIRED_PLANS } from "./plans";

const tx = prismaMock as unknown as Prisma.TransactionClient;
beforeEach(() => resetPrismaMock());

describe("applyPriceList", () => {
  it("gives the plans already there their new price and people, and nothing else", async () => {
    prismaMock.plan.updateMany.mockResolvedValue({ count: 1 });
    await applyPriceList(tx);
    expect(prismaMock.plan.create).not.toHaveBeenCalled();
    expect(prismaMock.plan.updateMany).toHaveBeenCalledWith({
      where: { name: "Pequeno" },
      data: { audience: "Até 100 pessoas", price: 500, priceMax: null, priceFrom: false, guestLimit: 100, isPublic: true },
    });
  });

  it("adds the ones missing", async () => {
    prismaMock.plan.updateMany.mockResolvedValue({ count: 0 });
    await applyPriceList(tx);
    expect(prismaMock.plan.create).toHaveBeenCalledTimes(EVENT_PLANS.length);
  });

  it("removes the older plans only where nobody has them, and hides the rest", async () => {
    prismaMock.plan.updateMany.mockResolvedValue({ count: 1 });
    await applyPriceList(tx);
    expect(prismaMock.plan.deleteMany).toHaveBeenCalledWith({ where: { name: { in: RETIRED_PLANS }, users: { none: {} }, invitations: { none: {} } } });
    expect(prismaMock.plan.updateMany).toHaveBeenLastCalledWith({ where: { name: { in: RETIRED_PLANS } }, data: { isPublic: false } });
    expect(RETIRED_PLANS).not.toContain("Fundador");
  });
});
