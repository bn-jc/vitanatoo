import { describe, it, expect } from "vitest";
import { coupleInitials, formatCoupleFirstNames, formatCoupleNames, inCoupleOrder, inviteTitle, isNameOrder } from "./couple-names";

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

describe("inviteTitle", () => {
  const inv = { groomName: "Benjamim", brideName: "Luísa", nameOrder: "bride-first" };

  it("defaults to 'Casamento de' the couple's first names", () => {
    expect(inviteTitle(inv)).toBe("Casamento de Luísa & Benjamim");
    expect(inviteTitle({ ...inv, shareTitle: "   " })).toBe("Casamento de Luísa & Benjamim");
  });

  it("uses the couple's own title when set", () => {
    expect(inviteTitle({ ...inv, shareTitle: " Casamento de Luy & Ben " })).toBe("Casamento de Luy & Ben");
  });
});

describe("coupleInitials", () => {
  it("takes each first name's initial, in the couple's order", () => {
    expect(coupleInitials({ groomName: "tomás Nhantumbo", brideName: "Helena" })).toEqual(["T", "H"]);
    expect(coupleInitials({ groomName: "Tomás", brideName: "Helena", nameOrder: "bride-first" })).toEqual(["H", "T"]);
  });

  it("leaves out a blank name", () => {
    expect(coupleInitials({ groomName: "", brideName: "Helena" })).toEqual(["H"]);
  });
});
