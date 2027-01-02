import { describe, expect, it } from "vitest";
import { offerDay, offerProblem, offerState, offerToday, parseOffer, withOffer, type PlanOffer } from "./plan-offer";
import { EVENT_PLANS, planExtras, toPlanInfo } from "./plans";

const plans = EVENT_PLANS.map((p) => toPlanInfo({ id: p.name, ...p }));
const offer: PlanOffer = { name: "Dia dos Namorados", from: "2027-02-10", until: "2027-02-14", prices: { Essencial: 750, Completo: 950 } };

describe("plan offers", () => {
  it("runs from the start of its first day to the end of its last, in Mozambique", () => {
    const at = (time: string) => offerState(offer, offerToday(new Date(time)));
    expect(at("2027-02-09T21:59:59Z")).toBe("coming");
    expect(at("2027-02-09T22:00:00Z")).toBe("running");
    expect(at("2027-02-14T21:59:59Z")).toBe("running");
    expect(at("2027-02-14T22:00:00Z")).toBe("over");
  });

  it("lowers only its plans' prices, only while it runs, and the extras with them", () => {
    const sold = withOffer(plans, offer, "2027-02-14");
    expect(sold.map((p) => p.price)).toEqual([500, 750, 950]);
    expect(sold[0].offer).toBeUndefined();
    expect(sold[1].offer).toEqual({ name: "Dia dos Namorados", until: "2027-02-14", regularPrice: 1000 });
    expect(planExtras(sold[1])).toEqual({ people: 100, price: 375 });
    for (const day of ["2027-02-09", "2027-02-15"]) expect(withOffer(plans, offer, day)).toBe(plans);
    expect(withOffer(plans, null, "2027-02-14")).toBe(plans);
  });

  it("never raises a price: one lowered since below the offer stays as it is", () => {
    const cheaper = plans.map((p) => ({ ...p, price: 600 }));
    expect(withOffer(cheaper, offer, "2027-02-12").map((p) => p.price)).toEqual([600, 600, 600]);
  });

  it("checks what's typed", () => {
    const parse = (over: object) => parseOffer({ ...offer, ...over });
    expect(parse({ prices: { Pequeno: "", Essencial: "750" } }).offer?.prices).toEqual({ Essencial: 750 });
    expect(parse({ name: " " }).error).toMatch(/nome/);
    expect(parse({ until: "" }).error).toMatch(/último dia/);
    expect(parse({ until: "2027-02-30" }).error).toMatch(/último dia/);
    expect(parse({ until: "2027-02-01" }).error).toMatch(/antes do primeiro/);
    expect(parse({ until: "2028-02-14" }).error).toMatch(/31 dias/);
    expect(parse({ until: "2027-03-12" }).error).toBeUndefined();
    expect(parse({ until: "2027-03-13" }).error).toMatch(/31 dias/);
    expect(parse({ prices: {} }).error).toMatch(/pelo menos um/);
    expect(parse({ prices: { Essencial: "7.5" } }).error).toMatch(/inteiros/);
    expect(parseOffer(null).error).toBeDefined();
  });

  it("refuses one that's over, not lower, or on a plan without a fixed price", () => {
    expect(offerProblem(offer, plans, "2027-02-01")).toBeNull();
    expect(offerProblem(offer, plans, "2027-02-15")).toMatch(/já passou/);
    expect(offerProblem({ ...offer, prices: { Essencial: 1000 } }, plans, "2027-02-01")).toMatch(/Essencial tem de ser menor/);
    expect(offerProblem({ ...offer, prices: { gone: 10 } }, plans, "2027-02-01")).toMatch(/já não existe/);
    expect(offerProblem(offer, plans.map((p) => ({ ...p, priceFrom: true })), "2027-02-01")).toMatch(/preço fixo/);
  });

  it("writes a day in words", () => expect(offerDay("2027-02-14")).toBe("14 de fevereiro"));
});
