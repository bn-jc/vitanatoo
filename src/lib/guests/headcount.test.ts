import { describe, it, expect } from "vitest";
import { countPeople, headcountStats } from "./headcount";

describe("countPeople", () => {
  it("sums people (each entry's count), per status", () => {
    expect(countPeople([
      { status: "CONFIRMED", count: 2 },
      { status: "CONFIRMED", count: 1 },
      { status: "PENDING", count: 4 },
      { status: "DECLINED", count: 3 },
    ])).toEqual({ total: 10, confirmed: 3, pending: 4, declined: 3 });
  });

  it("counts the people not coming from a smaller confirmation as declined, so the numbers still add up", () => {
    expect(countPeople([
      { status: "CONFIRMED", count: 4, attendingCount: 3 },
      { status: "PENDING", count: 2, attendingCount: null },
    ])).toEqual({ total: 6, confirmed: 3, pending: 2, declined: 1 });
  });

  it("is all zeros with no guests", () => {
    expect(countPeople([])).toEqual({ total: 0, confirmed: 0, pending: 0, declined: 0 });
  });
});

describe("headcountStats", () => {
  it("builds the four cards in order, each with the guest-list filter it opens", () => {
    const stats = headcountStats({ total: 10, confirmed: 3, pending: 4, declined: 3 }, "Total Convidados");
    expect(stats.map((s) => [s.label, s.value, s.filter])).toEqual([
      ["Total Convidados", 10, "ALL"],
      ["Confirmados", 3, "CONFIRMED"],
      ["Pendentes", 4, "PENDING"],
      ["Recusados", 3, "DECLINED"],
    ]);
  });
});
