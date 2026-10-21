import { describe, expect, it } from "vitest";
import { doorEntries, doorParty, doorTotals, nameInitial } from "./door-list";

describe("doorParty", () => {
  it("lists named companions and leaves room for the unnamed ones", () => {
    expect(doorParty({ count: 4, status: "CONFIRMED", companionNames: JSON.stringify(["Rui", "Sara"]) }))
      .toEqual({ coming: true, people: 4, named: ["Rui", "Sara"], unnamed: 1 });
  });

  it("counts only the people coming when they confirmed for fewer", () => {
    expect(doorParty({ count: 4, status: "CONFIRMED", attendingCount: 2, companionNames: JSON.stringify(["Rui", "Sara"]) }))
      .toEqual({ coming: true, people: 2, named: ["Rui"], unnamed: 0 });
  });

  it("a guest on their own has no companions", () => {
    expect(doorParty({ count: 1, status: "PENDING" })).toEqual({ coming: true, people: 1, named: [], unnamed: 0 });
  });

  it("nobody to tick for a guest who declined", () => {
    expect(doorParty({ count: 3, status: "DECLINED", companionNames: JSON.stringify(["Rui"]) }))
      .toEqual({ coming: false, people: 0, named: [], unnamed: 0 });
  });
});

describe("doorTotals", () => {
  it("adds up who's expected and how they answered", () => {
    expect(doorTotals([
      { count: 2, status: "CONFIRMED" },
      { count: 3, status: "CONFIRMED", attendingCount: 1 },
      { count: 2, status: "PENDING" },
      { count: 4, status: "DECLINED" },
    ])).toEqual({ invites: 4, people: 5, confirmed: 2, pending: 1, declined: 1 });
  });
});

describe("nameInitial", () => {
  it("files accented names with their plain letter", () => {
    expect(nameInitial("Ângela")).toBe("A");
    expect(nameInitial(" élio")).toBe("E");
    expect(nameInitial("123")).toBe("#");
  });
});

describe("doorEntries", () => {
  it("files each named companion under their own name, pointing to their guest", () => {
    const beatriz = { name: "Beatriz Cossa", count: 3, status: "CONFIRMED", companionNames: JSON.stringify(["Carlos Cossa", "Ana Cossa"]) };
    const duarte = { name: "Duarte Lopes", count: 2, status: "DECLINED", companionNames: JSON.stringify(["Zé"]) };
    expect(doorEntries([beatriz, duarte]).map((e) => [e.kind, e.name, e.guest.name])).toEqual([
      ["pointer", "Ana Cossa", "Beatriz Cossa"],
      ["guest", "Beatriz Cossa", "Beatriz Cossa"],
      ["pointer", "Carlos Cossa", "Beatriz Cossa"],
      ["guest", "Duarte Lopes", "Duarte Lopes"],
    ]);
  });
});
