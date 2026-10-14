import { describe, it, expect } from "vitest";
import { peopleComing, isComingWithFewer, normalizeAttendingCount, seatsTaken } from "./attending";

describe("peopleComing", () => {
  it("is everyone invited unless they said fewer", () => {
    expect(peopleComing({ count: 4 })).toBe(4);
    expect(peopleComing({ count: 4, attendingCount: null })).toBe(4);
    expect(peopleComing({ count: 4, attendingCount: 3 })).toBe(3);
  });

  it("never more than invited, nor fewer than one", () => {
    expect(peopleComing({ count: 2, attendingCount: 5 })).toBe(2);
    expect(peopleComing({ count: 3, attendingCount: 0 })).toBe(1);
  });
});

describe("isComingWithFewer", () => {
  it("only when attendingCount is below the invite", () => {
    expect(isComingWithFewer({ count: 4, attendingCount: 3 })).toBe(true);
    expect(isComingWithFewer({ count: 4, attendingCount: null })).toBe(false);
    expect(isComingWithFewer({ count: 4, attendingCount: 4 })).toBe(false);
  });
});

describe("normalizeAttendingCount", () => {
  it("stores fewer as the number, everyone (or blank) as null", () => {
    expect(normalizeAttendingCount(3, 4)).toBe(3);
    expect(normalizeAttendingCount("2", 4)).toBe(2);
    expect(normalizeAttendingCount(4, 4)).toBeNull();
    expect(normalizeAttendingCount(null, 4)).toBeNull();
    expect(normalizeAttendingCount("", 4)).toBeNull();
  });

  it("refuses more than invited, zero, or anything but a whole number", () => {
    expect(normalizeAttendingCount(5, 4)).toBeUndefined();
    expect(normalizeAttendingCount(0, 4)).toBeUndefined();
    expect(normalizeAttendingCount(2.5, 4)).toBeUndefined();
    expect(normalizeAttendingCount("três", 4)).toBeUndefined();
  });
});

describe("seatsTaken", () => {
  it("adds who's coming, leaving out who declined", () => {
    expect(seatsTaken([
      { status: "CONFIRMED", count: 4, attendingCount: 3 },
      { status: "PENDING", count: 2 },
      { status: "DECLINED", count: 5 },
    ])).toBe(5);
  });
});
