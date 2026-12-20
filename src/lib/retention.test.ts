import { describe, it, expect } from "vitest";
import { addMonths, daysUntil, isRetentionWarningDue, retentionDeletesOn } from "./retention";

const d = (iso: string) => new Date(iso);

describe("addMonths", () => {
  it("adds calendar months", () => {
    expect(addMonths(d("2027-10-09T00:00:00Z"), 6).toISOString()).toBe("2028-04-09T00:00:00.000Z");
  });
  it("clamps to the month's last day", () => {
    expect(addMonths(d("2027-08-31T00:00:00Z"), 6).toISOString()).toBe("2028-02-29T00:00:00.000Z");
    expect(addMonths(d("2026-08-31T00:00:00Z"), 6).toISOString()).toBe("2027-02-28T00:00:00.000Z");
  });
  it("goes back too", () => {
    expect(addMonths(d("2028-04-09T00:00:00Z"), -6).toISOString()).toBe("2027-10-09T00:00:00.000Z");
  });
});

describe("retentionDeletesOn", () => {
  it("is six months after the event", () => {
    expect(retentionDeletesOn("2027-10-09T00:00:00Z", null)?.toISOString()).toBe("2028-04-09T00:00:00.000Z");
  });
  it("never deletes an invitation without a date", () => {
    expect(retentionDeletesOn(null, null)).toBeNull();
    expect(retentionDeletesOn("not a date", null)).toBeNull();
  });
  it("gives 30 days' notice from when retention started, however old the event", () => {
    const started = d("2027-01-10T00:00:00Z");
    expect(retentionDeletesOn("2025-05-01T00:00:00Z", started)?.toISOString()).toBe("2027-02-09T00:00:00.000Z");
    // A later date stands.
    expect(retentionDeletesOn("2027-10-09T00:00:00Z", started)?.toISOString()).toBe("2028-04-09T00:00:00.000Z");
  });
});

describe("the notice", () => {
  const deletesOn = d("2028-04-09T00:00:00Z");
  it("shows during the last 30 days", () => {
    expect(isRetentionWarningDue(deletesOn, d("2028-03-09T00:00:00Z"))).toBe(false);
    expect(isRetentionWarningDue(deletesOn, d("2028-03-10T00:00:00Z"))).toBe(true);
    expect(isRetentionWarningDue(null, d("2028-04-09T00:00:00Z"))).toBe(false);
  });
  it("counts the days left", () => {
    expect(daysUntil(deletesOn, d("2028-04-01T12:00:00Z"))).toBe(8);
    expect(daysUntil(deletesOn, d("2028-04-09T00:00:00Z"))).toBe(0);
    expect(daysUntil(deletesOn, d("2028-05-01T00:00:00Z"))).toBe(0);
  });
});
