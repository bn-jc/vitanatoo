import { describe, it, expect } from "vitest";
import {
  canGetThankYou,
  canSendThankYouNow,
  manualThankYouCutoff,
  computeThankYouTriggerDate,
  getThankYouState,
  isValidThankYouDaysAfter,
  isWithinThankYouWindow,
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

describe("validators", () => {
  it("accepts whole days from 0 to 30 only", () => {
    expect(isValidThankYouDaysAfter(0)).toBe(true);
    expect(isValidThankYouDaysAfter(30)).toBe(true);
    expect(isValidThankYouDaysAfter(31)).toBe(false);
    expect(isValidThankYouDaysAfter(-1)).toBe(false);
    expect(isValidThankYouDaysAfter(1.5)).toBe(false);
    expect(isValidThankYouDaysAfter("2")).toBe(false);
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

describe("canSendThankYouNow", () => {
  it("is false without a date and before the wedding day, true from that UTC day on", () => {
    expect(canSendThankYouNow(null)).toBe(false);
    expect(canSendThankYouNow("not a date")).toBe(false);
    expect(canSendThankYouNow(wedding, new Date("2026-06-19T23:00:00Z"))).toBe(false);
    expect(canSendThankYouNow(wedding, new Date("2026-06-20T01:00:00Z"))).toBe(true);
    expect(canSendThankYouNow(wedding.toISOString(), new Date("2026-09-01T00:00:00Z"))).toBe(true);
  });
});

describe("canGetThankYou", () => {
  it("only confirmed guests with a phone who weren't thanked yet", () => {
    expect(canGetThankYou({ status: "CONFIRMED", phone: "841234567", thankYouNotifiedAt: null })).toBe(true);
    expect(canGetThankYou({ status: "CONFIRMED", phone: "841234567", thankYouNotifiedAt: "2026-06-21T08:00:00Z" })).toBe(false);
    expect(canGetThankYou({ status: "CONFIRMED", phone: null })).toBe(false);
    expect(canGetThankYou({ status: "PENDING", phone: "841234567" })).toBe(false);
    expect(canGetThankYou({ status: "DECLINED", phone: "841234567" })).toBe(false);
  });
});
