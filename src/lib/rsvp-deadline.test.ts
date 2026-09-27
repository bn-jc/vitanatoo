import { describe, it, expect } from "vitest";
import { getRsvpDeadline, isRsvpDeadlinePassed, daysUntil, formatRsvpDeadline, isRsvpDeadlineToday } from "./rsvp-deadline";

// 20 April 2027, 23:59:59.999 in Maputo (UTC+2).
const END_OF_APRIL_20_MAPUTO = new Date("2027-04-20T21:59:59.999Z");

describe("getRsvpDeadline", () => {
  it("closes an explicit deadline at the end of that day in Maputo", () => {
    expect(getRsvpDeadline({ rsvpDeadlineDate: "2027-04-20", eventDate: "2027-05-01T15:00:00.000Z" })).toEqual({
      date: END_OF_APRIL_20_MAPUTO,
      isDefault: false,
    });
  });

  it("reads the stored midnight-UTC form (and Prisma Dates) as the same calendar day", () => {
    expect(getRsvpDeadline({ rsvpDeadlineDate: "2027-04-20T00:00:00.000Z" })?.date).toEqual(END_OF_APRIL_20_MAPUTO);
    expect(getRsvpDeadline({ rsvpDeadlineDate: new Date("2027-04-20T00:00:00.000Z") })?.date).toEqual(END_OF_APRIL_20_MAPUTO);
  });

  it("falls back to exactly 7 days before the event's start", () => {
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

  it("stays open for the whole deadline day in Maputo — the day guests are told they can still answer", () => {
    expect(isRsvpDeadlinePassed(inv, new Date("2027-04-20T06:00:00.000Z"))).toBe(false); // 08:00 Maputo
    expect(isRsvpDeadlinePassed(inv, new Date("2027-04-20T21:59:00.000Z"))).toBe(false); // 23:59 Maputo
  });

  it("closes once that day ends in Maputo", () => {
    expect(isRsvpDeadlinePassed(inv, new Date("2027-04-20T22:00:00.000Z"))).toBe(true); // 00:00 on the 21st, Maputo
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

describe("formatRsvpDeadline", () => {
  it("shows the deadline's date in Maputo, whatever the viewer's timezone", () => {
    expect(formatRsvpDeadline(END_OF_APRIL_20_MAPUTO)).toBe("20 de abril de 2027");
  });
});

describe("isRsvpDeadlineToday", () => {
  it("is true during the deadline day in Maputo and false the day before or after it closes", () => {
    expect(isRsvpDeadlineToday(END_OF_APRIL_20_MAPUTO, new Date("2027-04-19T22:30:00.000Z"))).toBe(true); // 00:30 on the 20th, Maputo
    expect(isRsvpDeadlineToday(END_OF_APRIL_20_MAPUTO, new Date("2027-04-19T21:00:00.000Z"))).toBe(false); // 23:00 on the 19th, Maputo
    expect(isRsvpDeadlineToday(END_OF_APRIL_20_MAPUTO, new Date("2027-04-20T22:00:00.000Z"))).toBe(false); // closed
  });
});
