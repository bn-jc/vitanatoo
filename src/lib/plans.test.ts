import { describe, it, expect } from "vitest";
import { CUSTOM_PLAN, DEFAULT_PLANS, EVENT_PLANS, PLAN_FEATURES_MAX, SUPPORT_FEATURE, formatMeticais, formatPlanPrice, parsePlanInput, planLimitsLine, planMovesAlong, planPriceLabel, toPlanInfo, withSupport } from "./plans";

const nb = "\u00a0";

describe("formatPlanPrice", () => {
  it("groups thousands with a no-break space, for one price, a range or 'from'", () => {
    expect(formatMeticais(950)).toBe("950");
    expect(formatMeticais(12000)).toBe(`12${nb}000`);
    expect(formatPlanPrice({ price: 4000, priceMax: null, priceFrom: false })).toBe(`4${nb}000`);
    expect(formatPlanPrice({ price: 1500, priceMax: 2500, priceFrom: false })).toBe(`1${nb}500 – 2${nb}500`);
    expect(formatPlanPrice({ price: 12000, priceMax: null, priceFrom: true })).toBe(`12${nb}000+`);
  });
});

describe("planLimitsLine", () => {
  it("says what the plan allows", () => {
    expect(planLimitsLine({ eventType: "wedding", guestLimit: 120, invitationLimit: 1 })).toBe("Só casamentos · até 120 pessoas por convite · 1 convite");
    expect(planLimitsLine({ eventType: null, guestLimit: null, invitationLimit: null })).toBe("Qualquer evento · convidados sem limite · convites sem limite");
  });
});

describe("parsePlanInput", () => {
  const valid = { name: "Essencial", audience: "Até 120", features: "Um\n\n Dois ", price: "4 000", guestLimit: "120", invitationLimit: "1", eventType: "wedding" };

  it("reads a new plan, numbers as text included, and tidies the features", () => {
    const { data } = parsePlanInput(valid);
    expect(data).toMatchObject({ name: "Essencial", price: 4000, guestLimit: 120, invitationLimit: 1, eventType: "wedding", features: "Um\nDois", priceMax: null, isPublic: true });
  });

  it("takes blank limits as no limit and a blank type as any", () => {
    const { data } = parsePlanInput({ ...valid, guestLimit: "", invitationLimit: null, eventType: "" });
    expect(data).toMatchObject({ guestLimit: null, invitationLimit: null, eventType: null });
  });

  it("refuses a missing name or price, a bad range, a range with 'from', and unknown types", () => {
    for (const body of [
      { ...valid, name: "" },
      { ...valid, price: "" },
      { ...valid, price: "-5" },
      { ...valid, price: "12.5" },
      { ...valid, priceMax: "3000" },
      { ...valid, priceMax: "9000", priceFrom: true },
      { ...valid, guestLimit: "0" },
      { ...valid, eventType: "baptism" },
      { ...valid, features: Array.from({ length: 9 }, (_, i) => `item ${i}`) },
    ]) {
      expect(parsePlanInput(body).error, JSON.stringify(body)).toBeTruthy();
    }
  });

  it("on an update, keeps what the body leaves out", () => {
    const base = DEFAULT_PLANS[1];
    const { data } = parsePlanInput({ price: 4500 }, base);
    expect(data).toEqual({ ...base, price: 4500 });
  });

  it("the starting plans are all valid as they are", () => {
    for (const plan of [...DEFAULT_PLANS, ...EVENT_PLANS, CUSTOM_PLAN]) {
      const { data, error } = parsePlanInput({ ...plan });
      expect(error).toBeUndefined();
      expect(data).toEqual(plan);
    }
  });
});

describe("a plan by quote", () => {
  it("has no price, and is still a paid plan", () => {
    expect(planPriceLabel(CUSTOM_PLAN)).toBe("Sob orçamento");
    expect(planPriceLabel({ price: 0, priceMax: null, priceFrom: false })).toBe("0 MZN");
    expect(planMovesAlong(CUSTOM_PLAN)).toBe(true);
    expect(planMovesAlong({ price: 0, priceFrom: false })).toBe(false);
  });

  it("is saved with the price left empty, which any other plan needs", () => {
    expect(parsePlanInput({ price: "" }, CUSTOM_PLAN).data?.price).toBe(0);
    expect(parsePlanInput({ price: "15000" }, CUSTOM_PLAN).data?.price).toBe(15000);
    expect(parsePlanInput({ priceFrom: false }, CUSTOM_PLAN).error).toBeDefined();
    expect(parsePlanInput({ price: "", priceFrom: false }, CUSTOM_PLAN).error).toBeDefined();
    expect(parsePlanInput({ price: "" }, EVENT_PLANS[0]).error).toBeDefined();
  });
});

describe("withSupport", () => {
  it("adds the line once, after what the plan already says, and only with room for it", () => {
    expect(withSupport("Mesas\nMural")).toBe(`Mesas\nMural\n${SUPPORT_FEATURE}`);
    expect(withSupport(EVENT_PLANS[0].features)).toBeNull();
    expect(withSupport(Array.from({ length: PLAN_FEATURES_MAX }, (_, i) => `Item ${i}`).join("\n"))).toBeNull();
  });
});

describe("toPlanInfo", () => {
  it("lists the features and drops an unknown type", () => {
    const info = toPlanInfo({ id: "p1", ...DEFAULT_PLANS[0], eventType: "other" });
    expect(info.features).toHaveLength(3);
    expect(info.eventType).toBeNull();
  });
});
