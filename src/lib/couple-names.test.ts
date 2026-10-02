import { describe, it, expect } from "vitest";
import { formatCoupleFirstNames, formatCoupleNames, inCoupleOrder, isNameOrder } from "./couple-names";

describe("isNameOrder", () => {
  it("accepts only the two orders", () => {
    expect(isNameOrder("groom-first")).toBe(true);
    expect(isNameOrder("bride-first")).toBe(true);
    expect(isNameOrder("alphabetical")).toBe(false);
    expect(isNameOrder(null)).toBe(false);
  });
});

describe("inCoupleOrder", () => {
  it("puts the bride first when chosen", () => {
    expect(inCoupleOrder("Ben", "Luy", "bride-first")).toEqual(["Luy", "Ben"]);
    expect(inCoupleOrder("Ben", "Luy", "groom-first")).toEqual(["Ben", "Luy"]);
  });

  it("keeps the spot's own order when none was chosen", () => {
    expect(inCoupleOrder("Ben", "Luy", null)).toEqual(["Ben", "Luy"]);
    expect(inCoupleOrder("Ben", "Luy", undefined, "bride-first")).toEqual(["Luy", "Ben"]);
    expect(inCoupleOrder("Ben", "Luy", "nonsense")).toEqual(["Ben", "Luy"]);
  });

  it("the couple's choice beats the spot's fallback", () => {
    expect(inCoupleOrder("Ben", "Luy", "groom-first", "bride-first")).toEqual(["Ben", "Luy"]);
  });
});

describe("formatCoupleNames", () => {
  it("joins in the chosen order", () => {
    expect(formatCoupleNames("Ben", "Luy")).toBe("Ben & Luy");
    expect(formatCoupleNames("Ben", "Luy", "bride-first")).toBe("Luy & Ben");
  });

  it("never leaves a lone ampersand", () => {
    expect(formatCoupleNames("Ben", "  ", "bride-first")).toBe("Ben");
    expect(formatCoupleNames(null, null)).toBe("");
  });
});

describe("formatCoupleFirstNames", () => {
  it("uses first names in the invitation's order", () => {
    expect(formatCoupleFirstNames({ groomName: "Ben Chambule", brideName: "Luy Matos", nameOrder: "bride-first" })).toBe("Luy & Ben");
    expect(formatCoupleFirstNames({ groomName: "Ben Chambule", brideName: "Luy Matos" })).toBe("Ben & Luy");
  });
});
