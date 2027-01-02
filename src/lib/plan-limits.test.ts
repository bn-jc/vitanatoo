import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { FREE_NEEDS_DATE, FREE_ONE_AT_A_TIME, accountPlanFor, guestLimitRefusal, keepsakeRefusal, tablesRefusal, newInvitationPlan, peopleLimitRefusal, publishRefusal, whatsAppSendRefusal, withPlanWhere, PLAN_LIMIT, PLAN_REQUIRED } from "./plan-limits";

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

const event = (overrides: Record<string, unknown> = {}) => ({ id: "inv1", userId: "u1", planId: null, type: "wedding", eventDate: new Date("2099-10-09"), ...overrides });

beforeEach(() => {
  resetPrismaMock();
  vi.stubEnv("INSTANCE_MODE", "platform");
});
afterEach(() => vi.unstubAllEnvs());

describe("off the shared app", () => {
  it("allows everything and never asks the database", async () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect(await publishRefusal(event({ eventDate: null }))).toBeNull();
    expect(whatsAppSendRefusal({ planId: null })).toBeNull();
    expect(tablesRefusal({ planId: null })).toBeNull();
    expect(keepsakeRefusal({ planId: null })).toBeNull();
    expect(await newInvitationPlan("u1", { type: "birthday" })).toEqual({});
    expect(await guestLimitRefusal("inv1", 5000)).toBeNull();
    expect(withPlanWhere()).toEqual({});
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.invitation.findUnique).not.toHaveBeenCalled();
  });
});

describe("an event on the free plan", () => {
  beforeEach(() => { people(100); prismaMock.invitation.count.mockResolvedValue(0); });

  it("publishes with a date and up to 100 people, one at a time", async () => {
    expect(await publishRefusal(event())).toBeNull();
    expect((await publishRefusal(event({ eventDate: null })))?.error).toBe(FREE_NEEDS_DATE);
    people(101);
    const tooMany = await publishRefusal(event());
    expect(tooMany?.code).toBe(PLAN_REQUIRED);
    expect(tooMany?.error).toMatch(/até 100 pessoas, e a sua lista tem 101/);
    people(10);
    prismaMock.invitation.count.mockResolvedValue(1);
    expect((await publishRefusal(event()))?.error).toBe(FREE_ONE_AT_A_TIME);
    // Only the account's other free ones still to come.
    expect(prismaMock.invitation.count).toHaveBeenLastCalledWith({ where: {
      userId: "u1", id: { not: "inv1" }, planId: null, status: "PUBLISHED", OR: [{ eventDate: null }, { eventDate: { gte: expect.any(Date) } }],
    } });
  });

  it("holds any number of guests as a draft, and 100 people once published", async () => {
    eventHas(null);
    expect(await guestLimitRefusal("inv1", 500)).toBeNull();
    prismaMock.invitation.findUnique.mockResolvedValue({ plan: null, extraGuests: 0, status: "PUBLISHED" } as never);
    people(98);
    expect(await guestLimitRefusal("inv1", 2)).toBeNull();
    expect((await guestLimitRefusal("inv1", 3))?.error).toMatch(/plano Grátis vai até 100 pessoas, e este convite ficaria com 101/);
  });

  it("has nothing sent by Vitana, no tables and no keepsake, except the tools of one from before the free plan", () => {
    expect(whatsAppSendRefusal({ planId: null })?.code).toBe(PLAN_REQUIRED);
    expect(whatsAppSendRefusal({ planId: null, oldTerms: true } as never)?.code).toBe(PLAN_REQUIRED);
    expect(withPlanWhere()).toEqual({ planId: { not: null } });
    for (const refusal of [tablesRefusal, keepsakeRefusal]) {
      expect(refusal({ planId: null })?.code).toBe(PLAN_REQUIRED);
      expect(refusal({ planId: null, oldTerms: true })).toBeNull();
      expect(refusal({ planId: "p1" })).toBeNull();
    }
  });
});

describe("an event with a plan", () => {
  it("publishes and sends, for the plan's type of event", async () => {
    eventHas(plan());
    expect(await publishRefusal(event({ planId: "p1" }))).toBeNull();
    expect(whatsAppSendRefusal({ planId: "p1" })).toBeNull();
    expect((await publishRefusal(event({ planId: "p1", type: "birthday" })))?.error).toContain("só para casamentos");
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
