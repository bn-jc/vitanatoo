import { describe, it, expect } from "vitest";
import {
  validateGroupName,
  sameGroupName,
  matchesGroupFilter,
  groupGuestsByGroup,
  UNGROUPED_FILTER,
  GUEST_GROUP_NAME_MAX,
} from "./groups";

describe("validateGroupName", () => {
  it("trims and collapses inner whitespace", () => {
    expect(validateGroupName("  Família   da Noiva ")).toEqual({ name: "Família da Noiva" });
  });

  it.each([undefined, null, 42, "", "   ", "x".repeat(GUEST_GROUP_NAME_MAX + 1)])("rejects %s", (raw) => {
    expect(validateGroupName(raw)).toHaveProperty("error");
  });
});

describe("sameGroupName", () => {
  it("ignores case and accents", () => {
    expect(sameGroupName("Família da Noiva", "familia da noiva")).toBe(true);
    expect(sameGroupName("Amigos", "Amigos do Noivo")).toBe(false);
  });
});

describe("matchesGroupFilter", () => {
  it("handles ALL, ungrouped and a specific group", () => {
    expect(matchesGroupFilter({ groupId: "a" }, "ALL")).toBe(true);
    expect(matchesGroupFilter({ groupId: null }, UNGROUPED_FILTER)).toBe(true);
    expect(matchesGroupFilter({}, UNGROUPED_FILTER)).toBe(true);
    expect(matchesGroupFilter({ groupId: "a" }, UNGROUPED_FILTER)).toBe(false);
    expect(matchesGroupFilter({ groupId: "a" }, "a")).toBe(true);
    expect(matchesGroupFilter({ groupId: "a" }, "b")).toBe(false);
  });
});

describe("groupGuestsByGroup", () => {
  const groups = [{ id: "a", name: "Família" }, { id: "b", name: "Amigos" }, { id: "c", name: "Vazio" }];

  it("puts each guest in exactly one section, in group order, ungrouped last, and drops empty groups", () => {
    const guests = [
      { id: "1", groupId: "b" },
      { id: "2", groupId: null },
      { id: "3", groupId: "a" },
      { id: "4", groupId: "b" },
      { id: "5", groupId: "deleted-group" },
    ];
    const sections = groupGuestsByGroup(guests, groups);
    expect(sections.map((s) => [s.name, s.guests.map((g) => g.id)])).toEqual([
      ["Família", ["3"]],
      ["Amigos", ["1", "4"]],
      ["Sem grupo", ["2", "5"]],
    ]);
    expect(sections.flatMap((s) => s.guests)).toHaveLength(guests.length);
  });

  it("returns no sections for no guests", () => {
    expect(groupGuestsByGroup([], groups)).toEqual([]);
  });
});
