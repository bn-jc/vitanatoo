import { describe, it, expect } from "vitest";
import {
  manualThankYouCutoff,
  computeThankYouTriggerDate,
  getThankYouState,
  isThankYouAudience,
  isValidThankYouDaysAfter,
  isWithinThankYouWindow,
  statusesForAudience,
} from "./thank-you-notifications";

const wedding = new Date("2026-06-20T15:00:00Z");

describe("computeThankYouTriggerDate", () => {
  it("adds the configured days to the wedding's UTC calendar day", () => {
    expect(computeThankYouTriggerDate(wedding, 3).toISOString()).toBe("2026-06-23T00:00:00.000Z");
    expect(computeThankYouTriggerDate(wedding, 0).toISOString()).toBe("2026-06-20T00:00:00.000Z");
  });

  it("falls back to 1 day for a missing or out-of-range value", () => {
    expect(computeThankYouTriggerDate(wedding, null).toISOString()).toBe("2026-06-21T00:00:00.000Z");
    expect(computeThankYouTriggerDate(wedding, 99).toISOString()).toBe("2026-06-21T00:00:00.000Z");
  });
});

describe("isWithinThankYouWindow", () => {
  const trigger = new Date("2026-06-21T00:00:00Z");
  it("is open from the trigger day through the grace period", () => {
    expect(isWithinThankYouWindow(trigger, new Date("2026-06-20T23:59:00Z"))).toBe(false);
    expect(isWithinThankYouWindow(trigger, new Date("2026-06-21T08:00:00Z"))).toBe(true);
    expect(isWithinThankYouWindow(trigger, new Date("2026-06-28T23:00:00Z"))).toBe(true);
    expect(isWithinThankYouWindow(trigger, new Date("2026-06-29T00:00:00Z"))).toBe(false);
  });
});

describe("statusesForAudience", () => {
  it("maps each audience to guest statuses, defaulting to CONFIRMED", () => {
    expect(statusesForAudience("CONFIRMED")).toEqual(["CONFIRMED"]);
    expect(statusesForAudience("RESPONDED")).toEqual(["CONFIRMED", "DECLINED"]);
    expect(statusesForAudience("ALL")).toEqual(["CONFIRMED", "DECLINED", "PENDING"]);
    expect(statusesForAudience("bogus")).toEqual(["CONFIRMED"]);
    expect(statusesForAudience(null)).toEqual(["CONFIRMED"]);
  });
});

describe("validators", () => {
  it("accepts whole days from 0 to 30 only", () => {
    expect(isValidThankYouDaysAfter(0)).toBe(true);
    expect(isValidThankYouDaysAfter(30)).toBe(true);
    expect(isValidThankYouDaysAfter(31)).toBe(false);
    expect(isValidThankYouDaysAfter(-1)).toBe(false);
    expect(isValidThankYouDaysAfter(1.5)).toBe(false);
    expect(isValidThankYouDaysAfter("2")).toBe(false);
  });

  it("accepts only the known audiences", () => {
    expect(isThankYouAudience("RESPONDED")).toBe(true);
    expect(isThankYouAudience("DECLINED")).toBe(false);
  });
});

describe("getThankYouState", () => {
  const base = { thankYouEnabled: true, thankYouDaysAfter: 1, eventDate: wedding.toISOString() };

  it("reports off and missing-date states", () => {
    expect(getThankYouState({ ...base, thankYouEnabled: false })).toEqual({ kind: "off" });
    expect(getThankYouState({ ...base, eventDate: null })).toEqual({ kind: "no-date" });
  });

  it("is scheduled before, sending during, and past after the window", () => {
    expect(getThankYouState(base, new Date("2026-06-20T20:00:00Z")).kind).toBe("scheduled");
    expect(getThankYouState(base, new Date("2026-06-21T09:00:00Z")).kind).toBe("sending");
    expect(getThankYouState(base, new Date("2026-07-15T09:00:00Z")).kind).toBe("past");
  });
});

describe("manualThankYouCutoff", () => {
  it("is the start of the UTC day after the wedding", () => {
    expect(manualThankYouCutoff(new Date("2026-06-20T15:00:00Z"))).toEqual(new Date("2026-06-21T00:00:00Z"));
  });
});
