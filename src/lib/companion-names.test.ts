import { describe, it, expect } from "vitest";
import { parseCompanionNames, serializeCompanionNames, companionsLine, isMissingCompanionNames, fillCompanionsPlaceholder, COMPANION_NAME_MAX_LENGTH } from "./companion-names";

describe("parseCompanionNames", () => {
  it("reads the stored names", () => {
    expect(parseCompanionNames(JSON.stringify(["Carlos", "Dora"]))).toEqual(["Carlos", "Dora"]);
  });

  it("gives [] for nothing stored or anything malformed", () => {
    expect(parseCompanionNames(null)).toEqual([]);
    expect(parseCompanionNames("not json")).toEqual([]);
    expect(parseCompanionNames(JSON.stringify({ a: 1 }))).toEqual([]);
    expect(parseCompanionNames(JSON.stringify(["Carlos", 3, ""]))).toEqual(["Carlos"]);
  });
});

describe("serializeCompanionNames", () => {
  it("trims, drops blanks and stores JSON", () => {
    expect(serializeCompanionNames([" Carlos ", "", "Dora"], 3)).toBe(JSON.stringify(["Carlos", "Dora"]));
  });

  it("stores null when every name is blank", () => {
    expect(serializeCompanionNames(["", "  "], 3)).toBeNull();
    expect(serializeCompanionNames([], 1)).toBeNull();
  });

  it("refuses more than count - 1 names", () => {
    expect(serializeCompanionNames(["Carlos"], 1)).toBeUndefined();
    expect(serializeCompanionNames(["Carlos", "Dora"], 2)).toBeUndefined();
  });

  it("takes the stored JSON shape, or null, too", () => {
    expect(serializeCompanionNames(JSON.stringify(["Carlos"]), 2)).toBe(JSON.stringify(["Carlos"]));
    expect(serializeCompanionNames(null, 2)).toBeNull();
    expect(serializeCompanionNames("not json", 2)).toBeUndefined();
  });

  it("refuses anything but a list of short strings", () => {
    expect(serializeCompanionNames("Carlos", 2)).toBeUndefined();
    expect(serializeCompanionNames([3], 2)).toBeUndefined();
    expect(serializeCompanionNames(["x".repeat(COMPANION_NAME_MAX_LENGTH + 1)], 2)).toBeUndefined();
  });
});

describe("companionsLine", () => {
  const names = (...n: string[]) => JSON.stringify(n);

  it("joins the names the Portuguese way", () => {
    expect(companionsLine(names("Rui"))).toBe("com Rui");
    expect(companionsLine(names("Rui", "Sara"))).toBe("com Rui e Sara");
    expect(companionsLine(names("Rui", "Sara", "Tó"))).toBe("com Rui, Sara e Tó");
  });

  it("past `shown` names, says how many more", () => {
    expect(companionsLine(names("Rui", "Sara", "Tó", "Zé"), 2)).toBe("com Rui, Sara e mais 2");
    expect(companionsLine(names("Rui", "Sara"), 2)).toBe("com Rui e Sara");
  });

  it("is null with no names", () => {
    expect(companionsLine(null)).toBeNull();
    expect(companionsLine("[]")).toBeNull();
  });
});

describe("isMissingCompanionNames", () => {
  it("is true while some of the others aren't named, for a guest who hasn't declined", () => {
    expect(isMissingCompanionNames({ count: 3, status: "PENDING", companionNames: JSON.stringify(["Rui"]) })).toBe(true);
    expect(isMissingCompanionNames({ count: 3, status: "CONFIRMED", companionNames: null })).toBe(true);
  });

  it("counts only the others coming when the guest confirmed for fewer", () => {
    expect(isMissingCompanionNames({ count: 4, attendingCount: 2, status: "CONFIRMED", companionNames: JSON.stringify(["Rui"]) })).toBe(false);
    expect(isMissingCompanionNames({ count: 4, attendingCount: 1, status: "CONFIRMED" })).toBe(false);
    expect(isMissingCompanionNames({ count: 4, attendingCount: 3, status: "CONFIRMED", companionNames: JSON.stringify(["Rui"]) })).toBe(true);
  });

  it("is false for a guest invited alone, fully named, or who declined", () => {
    expect(isMissingCompanionNames({ count: 1, status: "PENDING" })).toBe(false);
    expect(isMissingCompanionNames({ count: 2, status: "CONFIRMED", companionNames: JSON.stringify(["Rui"]) })).toBe(false);
    expect(isMissingCompanionNames({ count: 3, status: "DECLINED" })).toBe(false);
  });
});

describe("fillCompanionsPlaceholder", () => {
  it("fills {{acompanhantes}} with the names", () => {
    expect(fillCompanionsPlaceholder("Contamos contigo {{acompanhantes}}!", JSON.stringify(["Rui", "Sara"]))).toBe("Contamos contigo com Rui e Sara!");
  });

  it("drops it, and the space before it, when no names are given", () => {
    expect(fillCompanionsPlaceholder("Contamos contigo {{acompanhantes}}!", null)).toBe("Contamos contigo!");
    expect(fillCompanionsPlaceholder("{{acompanhantes}}", "[]")).toBe("");
  });
});
