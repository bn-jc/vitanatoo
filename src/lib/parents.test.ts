import { describe, expect, it } from "vitest";
import { parentRows } from "./parents";

describe("parentRows", () => {
  it("is empty without names, or with the section off", () => {
    expect(parentRows({ groomFather: " ", brideMother: "" })).toEqual([]);
    expect(parentRows({ groomFather: "Jorge", showParents: false })).toEqual([]);
  });

  it("keeps each name on its own family's side when one is missing", () => {
    expect(parentRows({ groomFather: "Jorge", groomMother: "Madalena", brideMother: "Luísa" }))
      .toEqual([["Jorge", ""], ["Madalena", "Luísa"]]);
  });

  it("gives one column when only one family is named", () => {
    expect(parentRows({ brideFather: "Pascoal", brideMother: "Luísa" })).toEqual([["Pascoal"], ["Luísa"]]);
    expect(parentRows({ groomMother: "Madalena" })).toEqual([["Madalena"]]);
  });
});
