import { describe, it, expect } from "vitest";
import { computeReminderTriggerDate, getAutoReminderState, recentContactCutoff, wasRecentlyAutoReminded } from "./rsvp-reminder-notifications";

const DEADLINE = "2026-06-18T00:00:00.000Z"; // reminder goes out 2026-06-15
const TRIGGER = new Date("2026-06-15T00:00:00.000Z");

describe("computeReminderTriggerDate", () => {
  it("is RSVP_REMINDER_DAYS_BEFORE days before the deadline, at UTC midnight", () => {
    expect(computeReminderTriggerDate(new Date(DEADLINE))).toEqual(TRIGGER);
  });
});

describe("getAutoReminderState", () => {
  const now = (iso: string) => new Date(iso);

  it("is off when the invitation hasn't enabled it", () => {
    expect(getAutoReminderState({ rsvpReminderEnabled: false, rsvpDeadlineDate: DEADLINE })).toEqual({ kind: "off" });
    expect(getAutoReminderState({ rsvpDeadlineDate: DEADLINE })).toEqual({ kind: "off" });
  });

  it("flags an enabled reminder with no deadline to send against", () => {
    expect(getAutoReminderState({ rsvpReminderEnabled: true, rsvpDeadlineDate: null })).toEqual({ kind: "no-deadline" });
    expect(getAutoReminderState({ rsvpReminderEnabled: true })).toEqual({ kind: "no-deadline" });
  });

  it("is scheduled before the trigger day", () => {
    expect(getAutoReminderState({ rsvpReminderEnabled: true, rsvpDeadlineDate: DEADLINE }, now("2026-06-14T23:59:00Z"))).toEqual({
      kind: "scheduled",
      date: TRIGGER,
    });
  });

  it("is today on the trigger day, whatever the hour", () => {
    for (const t of ["2026-06-15T00:00:00Z", "2026-06-15T23:59:00Z"]) {
      expect(getAutoReminderState({ rsvpReminderEnabled: true, rsvpDeadlineDate: DEADLINE }, now(t))).toEqual({ kind: "today", date: TRIGGER });
    }
  });

  it("is past after the trigger day", () => {
    expect(getAutoReminderState({ rsvpReminderEnabled: true, rsvpDeadlineDate: DEADLINE }, now("2026-06-16T00:00:00Z"))).toEqual({
      kind: "past",
      date: TRIGGER,
    });
  });

  it("accepts a plain calendar-day deadline as the settings form stores it", () => {
    expect(getAutoReminderState({ rsvpReminderEnabled: true, rsvpDeadlineDate: "2026-06-18" }, now("2026-06-01T00:00:00Z"))).toEqual({
      kind: "scheduled",
      date: TRIGGER,
    });
  });
});

describe("recentContactCutoff", () => {
  it("is the start of the UTC day RSVP_REMINDER_RECENT_CONTACT_DAYS ago", () => {
    expect(recentContactCutoff(new Date("2026-06-15T09:00:00Z"))).toEqual(new Date("2026-06-12T00:00:00Z"));
  });
});

describe("wasRecentlyAutoReminded", () => {
  const now = new Date("2026-06-15T09:00:00Z");

  it("is true for a pending guest the automatic reminder reached within the window", () => {
    expect(wasRecentlyAutoReminded({ status: "PENDING", rsvpReminderNotifiedAt: "2026-06-12T08:00:00Z" }, now)).toBe(true);
  });

  it("is false once the window has passed, without a reminder, or after the guest answered", () => {
    expect(wasRecentlyAutoReminded({ status: "PENDING", rsvpReminderNotifiedAt: "2026-06-11T23:00:00Z" }, now)).toBe(false);
    expect(wasRecentlyAutoReminded({ status: "PENDING", rsvpReminderNotifiedAt: null }, now)).toBe(false);
    expect(wasRecentlyAutoReminded({ status: "CONFIRMED", rsvpReminderNotifiedAt: "2026-06-15T08:00:00Z" }, now)).toBe(false);
  });
});
