import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { accountPlanFor, guestLimitRefusal, newInvitationPlan, peopleLimitRefusal, publishRefusal, whatsAppSendRefusal, withPlanWhere, PLAN_LIMIT, PLAN_REQUIRED } from "./plan-limits";

const plan = (overrides: Record<string, unknown> = {}) => ({
  id: "p1", name: "Essencial", eventType: "wedding", guestLimit: 120, invitationLimit: 1, ...overrides,
});
const eventHas = (p: ReturnType<typeof plan> | null, extraGuests = 0) => {
  prismaMock.invitation.findUnique.mockResolvedValue({ plan: p, extraGuests } as never);
  prismaMock.plan.findUnique.mockResolvedValue(p as never);
};
const accountHas = (p: ReturnType<typeof plan> | null, covered = 0) => {
  prismaMock.user.findUnique.mockResolvedValue({ plan: p } as never);
  prismaMock.invitation.count.mockResolvedValue(covered);
};
const people = (n: number | null) => prismaMock.guest.aggregate.mockResolvedValue({ _sum: { count: n } } as never);

beforeEach(() => {
  resetPrismaMock();
  vi.stubEnv("INSTANCE_MODE", "platform");
});
afterEach(() => vi.unstubAllEnvs());

describe("off the shared app", () => {
  it("allows everything and never asks the database", async () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect(await publishRefusal({})).toBeNull();
    expect(whatsAppSendRefusal({ planId: null })).toBeNull();
    expect(await newInvitationPlan("u1", { type: "birthday" })).toEqual({});
    expect(await guestLimitRefusal("inv1", 5000)).toBeNull();
    expect(withPlanWhere()).toEqual({});
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.invitation.findUnique).not.toHaveBeenCalled();
  });
});

describe("an event without a plan", () => {
  it("can have guests added, but not be published or send", async () => {
    eventHas(null);
    expect(await guestLimitRefusal("inv1", 500)).toBeNull();
    expect((await publishRefusal({ planId: null }))?.code).toBe(PLAN_REQUIRED);
    expect(whatsAppSendRefusal({ planId: null })?.code).toBe(PLAN_REQUIRED);
    expect(withPlanWhere()).toEqual({ planId: { not: null } });
  });
});

describe("an event with a plan", () => {
  it("publishes and sends, for the plan's type of event", async () => {
    eventHas(plan());
    expect(await publishRefusal({ planId: "p1", type: "wedding" })).toBeNull();
    expect(whatsAppSendRefusal({ planId: "p1" })).toBeNull();
    expect((await publishRefusal({ planId: "p1", type: "birthday" }))?.error).toContain("só para casamentos");
  });

  it("keeps to its people, counting each guest's party and the extra ones paid for", async () => {
    eventHas(plan());
    people(118);
    expect(await guestLimitRefusal("inv1", 2)).toBeNull();
    const refused = await guestLimitRefusal("inv1", 3);
    expect(refused?.code).toBe(PLAN_LIMIT);
    expect(refused?.error).toContain("até 120 pessoas");
    expect(refused?.error).toContain("ficaria com 121");
    eventHas(plan(), 60);
    expect(await guestLimitRefusal("inv1", 62)).toBeNull();
    expect((await guestLimitRefusal("inv1", 63))?.error).toContain("até 180 pessoas");
  });

  it("doesn't count a changed guest twice, and lets an invitation already over the limit shrink", async () => {
    eventHas(plan({ guestLimit: 10 }));
    // Others add up to 8; the guest being changed goes from 2 to 2.
    prismaMock.guest.aggregate.mockResolvedValueOnce({ _sum: { count: 8 } } as never);
    expect(await guestLimitRefusal("inv1", 2, ["g1"])).toBeNull();
    // Over the limit already (14 with the guest at 6); shrinking them to 4 makes 12: allowed.
    prismaMock.guest.aggregate
      .mockResolvedValueOnce({ _sum: { count: 8 } } as never)
      .mockResolvedValueOnce({ _sum: { count: 14 } } as never);
    expect(await guestLimitRefusal("inv1", 4, ["g1"])).toBeNull();
  });

  it("has no people limit when the plan has none", async () => {
    eventHas(plan({ guestLimit: null }), 50);
    expect(await guestLimitRefusal("inv1", 10_000)).toBeNull();
    expect(prismaMock.guest.aggregate).not.toHaveBeenCalled();
  });

  it("a copy with its guests fits the plan it gets, if any", async () => {
    eventHas(plan());
    expect(await peopleLimitRefusal("p1", 120)).toBeNull();
    expect((await peopleLimitRefusal("p1", 121))?.code).toBe(PLAN_LIMIT);
    expect(await peopleLimitRefusal(undefined, 900)).toBeNull();
  });
});

describe("the account's own plan, from before events had theirs", () => {
  it("covers new invitations of its type, up to its number and people", async () => {
    accountHas(plan({ invitationLimit: 2 }), 1);
    expect(await newInvitationPlan("u1", { type: "wedding" })).toEqual({ planId: "p1", planGrantedAt: expect.any(Date) });
    expect(await newInvitationPlan("u1", { type: "birthday" })).toEqual({});
    expect(await accountPlanFor("u1", {}, 121)).toBeNull();
    accountHas(plan({ invitationLimit: 2 }), 2);
    expect(await newInvitationPlan("u1", { type: "wedding" })).toEqual({});
    accountHas(plan({ invitationLimit: null, eventType: null, guestLimit: null }), 50);
    expect(await accountPlanFor("u1", { type: "birthday" }, 900)).toBe("p1");
    accountHas(null);
    expect(await newInvitationPlan("u1", {})).toEqual({});
  });
});
