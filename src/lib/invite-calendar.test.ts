import { describe, it, expect } from "vitest";
import { buildMonthGrid, daysUntil, countdownText } from "./invite-calendar";

describe("buildMonthGrid", () => {
  it("lays out the month Monday-first, with the wedding day", () => {
    // 1 October 2027 is a Friday.
    const g = buildMonthGrid("2027-10-09T12:00:00")!;
    expect(g.monthName).toBe("Outubro");
    expect(g.year).toBe(2027);
    expect(g.day).toBe(9);
    expect(g.weeks[0]).toEqual([null, null, null, null, 1, 2, 3]);
    expect(g.weeks[1]).toEqual([4, 5, 6, 7, 8, 9, 10]);
    expect(g.weeks.at(-1)).toEqual([25, 26, 27, 28, 29, 30, 31]);
    expect(g.weeks.every((w) => w.length === 7)).toBe(true);
  });

  it("pads the last week", () => {
    // February 2027: starts on a Monday, 28 days — exactly four weeks.
    expect(buildMonthGrid("2027-02-10T12:00:00")!.weeks).toHaveLength(4);
    // June 2027: starts on a Tuesday, ends on a Wednesday.
    expect(buildMonthGrid("2027-06-10T12:00:00")!.weeks.at(-1)).toEqual([28, 29, 30, null, null, null, null]);
  });

  it("is null without a valid date", () => {
    expect(buildMonthGrid(undefined)).toBeNull();
    expect(buildMonthGrid("not a date")).toBeNull();
  });
});

describe("daysUntil / countdownText", () => {
  const now = new Date("2026-10-07T22:30:00");
  it("counts whole calendar days, whatever the time of day", () => {
    expect(daysUntil("2027-10-09T09:00:00", now)).toBe(367);
    expect(daysUntil("2026-10-08T00:10:00", now)).toBe(1);
    expect(daysUntil("2026-10-07T08:00:00", now)).toBe(0);
  });

  it("words it, and says nothing once the day has passed", () => {
    expect(countdownText(367)).toBe("Faltam 367 dias para o «sim»");
    expect(countdownText(1)).toBe("Falta 1 dia para o «sim»");
    expect(countdownText(5, true)).toBe("Faltam 5 dias para a celebração");
    expect(countdownText(1, true)).toBe("Falta 1 dia para a celebração");
    expect(countdownText(0)).toBe("É hoje!");
    expect(countdownText(-2)).toBeNull();
    expect(countdownText(null)).toBeNull();
  });
});
