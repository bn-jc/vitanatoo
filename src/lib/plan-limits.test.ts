import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { guestLimitRefusal, invitationCreationRefusal, publishRefusal, whatsAppSendRefusal, withPlanWhere, PLAN_LIMIT, PLAN_REQUIRED } from "./plan-limits";

const plan = (overrides: Record<string, unknown> = {}) => ({
  id: "p1", name: "Essencial", eventType: "wedding", guestLimit: 120, invitationLimit: 1, ...overrides,
});
const withPlan = (p: ReturnType<typeof plan> | null) => prismaMock.user.findUnique.mockResolvedValue({ plan: p } as never);
const people = (n: number | null) => prismaMock.guest.aggregate.mockResolvedValue({ _sum: { count: n } } as never);

beforeEach(() => {
  resetPrismaMock();
  vi.stubEnv("INSTANCE_MODE", "platform");
});
afterEach(() => vi.unstubAllEnvs());

describe("off the shared app", () => {
  it("allows everything and never asks the database", async () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect(await publishRefusal("u1", {})).toBeNull();
    expect(await whatsAppSendRefusal("u1")).toBeNull();
    expect(await invitationCreationRefusal("u1", "birthday")).toBeNull();
    expect(await guestLimitRefusal("u1", "inv1", 5000)).toBeNull();
    expect(withPlanWhere()).toEqual({});
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });
});

describe("without a plan", () => {
  beforeEach(() => withPlan(null));

  it("can build (create invitations, add guests) but not publish or send", async () => {
    expect(await invitationCreationRefusal("u1", "wedding")).toBeNull();
    expect(await guestLimitRefusal("u1", "inv1", 500)).toBeNull();
    expect((await publishRefusal("u1", {}))?.code).toBe(PLAN_REQUIRED);
    expect((await whatsAppSendRefusal("u1"))?.code).toBe(PLAN_REQUIRED);
  });

  it("the automatic messages only go for accounts with a plan", () => {
    expect(withPlanWhere()).toEqual({ user: { planId: { not: null } } });
  });
});

describe("with a plan", () => {
  it("publishes and sends", async () => {
    withPlan(plan());
    expect(await publishRefusal("u1", { type: "wedding" })).toBeNull();
    expect(await whatsAppSendRefusal("u1")).toBeNull();
  });

  it("keeps to its type of event", async () => {
    withPlan(plan());
    expect((await invitationCreationRefusal("u1", "birthday"))?.error).toContain("só para casamentos");
    expect((await publishRefusal("u1", { type: "birthday" }))?.code).toBe(PLAN_LIMIT);
    withPlan(plan({ eventType: null }));
    prismaMock.invitation.count.mockResolvedValue(0);
    expect(await invitationCreationRefusal("u1", "birthday")).toBeNull();
  });

  it("keeps to its number of invitations", async () => {
    withPlan(plan({ invitationLimit: 2 }));
    prismaMock.invitation.count.mockResolvedValue(1);
    expect(await invitationCreationRefusal("u1", "wedding")).toBeNull();
    prismaMock.invitation.count.mockResolvedValue(2);
    expect((await invitationCreationRefusal("u1", "wedding"))?.error).toContain("permite 2 convites");
    withPlan(plan({ invitationLimit: null }));
    prismaMock.invitation.count.mockResolvedValue(50);
    expect(await invitationCreationRefusal("u1", "wedding")).toBeNull();
  });

  it("keeps to its people per invitation, counting each guest's party", async () => {
    withPlan(plan());
    people(118);
    expect(await guestLimitRefusal("u1", "inv1", 2)).toBeNull();
    const refused = await guestLimitRefusal("u1", "inv1", 3);
    expect(refused?.code).toBe(PLAN_LIMIT);
    expect(refused?.error).toContain("até 120 pessoas");
    expect(refused?.error).toContain("ficaria com 121");
  });

  it("doesn't count a changed guest twice, and lets an invitation already over the limit shrink", async () => {
    withPlan(plan({ guestLimit: 10 }));
    // Others add up to 8; the guest being changed goes from 2 to 2.
    prismaMock.guest.aggregate.mockResolvedValueOnce({ _sum: { count: 8 } } as never);
    expect(await guestLimitRefusal("u1", "inv1", 2, ["g1"])).toBeNull();
    // Over the limit already (14 with the guest at 6); shrinking them to 4 makes 12: allowed.
    prismaMock.guest.aggregate
      .mockResolvedValueOnce({ _sum: { count: 8 } } as never)
      .mockResolvedValueOnce({ _sum: { count: 14 } } as never);
    expect(await guestLimitRefusal("u1", "inv1", 4, ["g1"])).toBeNull();
  });

  it("has no people limit when the plan has none", async () => {
    withPlan(plan({ guestLimit: null }));
    expect(await guestLimitRefusal("u1", "inv1", 10_000)).toBeNull();
    expect(prismaMock.guest.aggregate).not.toHaveBeenCalled();
  });
});
