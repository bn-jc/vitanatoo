import { describe, it, expect } from "vitest";
import { getRsvpDeadline, isRsvpDeadlinePassed, daysUntil } from "./rsvp-deadline";

describe("getRsvpDeadline", () => {
  it("uses the explicit rsvpDeadlineDate when set", () => {
    expect(getRsvpDeadline({ rsvpDeadlineDate: "2027-04-20", eventDate: "2027-05-01T15:00:00.000Z" })).toEqual({
      date: new Date("2027-04-20"),
      isDefault: false,
    });
  });

  it("accepts Date values (as Prisma returns them)", () => {
    const d = new Date("2027-04-20T00:00:00.000Z");
    expect(getRsvpDeadline({ rsvpDeadlineDate: d })?.date).toEqual(d);
  });

  it("falls back to 7 days before the event", () => {
    expect(getRsvpDeadline({ eventDate: "2027-05-01T15:00:00.000Z" })).toEqual({
      date: new Date("2027-04-24T15:00:00.000Z"),
      isDefault: true,
    });
  });

  it("is null with neither date", () => {
    expect(getRsvpDeadline({})).toBeNull();
    expect(getRsvpDeadline({ rsvpDeadlineDate: null, eventDate: null })).toBeNull();
  });
});

describe("isRsvpDeadlinePassed", () => {
  const inv = { rsvpDeadlineDate: "2027-04-20T00:00:00.000Z" };

  it("is false before the deadline and true after it", () => {
    expect(isRsvpDeadlinePassed(inv, new Date("2027-04-19T23:59:59.000Z"))).toBe(false);
    expect(isRsvpDeadlinePassed(inv, new Date("2027-04-20T00:00:01.000Z"))).toBe(true);
  });

  it("is false when there's no deadline", () => {
    expect(isRsvpDeadlinePassed({}, new Date("2099-01-01"))).toBe(false);
  });
});

describe("daysUntil", () => {
  const deadline = new Date("2027-04-20T00:00:00.000Z");

  it("rounds any remaining time up to a whole day", () => {
    expect(daysUntil(deadline, new Date("2027-04-19T23:00:00.000Z"))).toBe(1);
    expect(daysUntil(deadline, new Date("2027-04-08T00:00:00.000Z"))).toBe(12);
  });

  it("is 0 once the deadline has passed", () => {
    expect(daysUntil(deadline, new Date("2027-04-21T00:00:00.000Z"))).toBe(0);
  });
});
