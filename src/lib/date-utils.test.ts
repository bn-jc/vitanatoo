import { describe, it, expect } from "vitest";
import {
  formatDate,
  formatDateBeautifully,
  getGoogleCalendarUrl,
  getIcsUrl,
  getOutlookUrl,
} from "./date-utils";
import type { Invitation } from "@/lib/invitations";

const baseInvitation = {
  id: "inv1",
  brideName: "Ana",
  groomName: "Bruno",
  eventDate: "2026-12-25T17:00:00.000Z",
  location: "Maputo",
} as unknown as Invitation;

const invitationWithoutDate = { ...baseInvitation, eventDate: undefined } as unknown as Invitation;

describe("formatDate", () => {
  it("returns the pt-PT long-form date for a valid date string", () => {
    expect(formatDate("2026-12-25T17:00:00.000Z")).toBe("25 de dezembro de 2026");
  });

  it("returns a placeholder for a missing date", () => {
    expect(formatDate(null)).toBe("Data a definir");
    expect(formatDate(undefined)).toBe("Data a definir");
    expect(formatDate("")).toBe("Data a definir");
  });
});

describe("formatDateBeautifully", () => {
  it("returns the weekday + full pt-PT date for a date-only string", () => {
    expect(formatDateBeautifully("2026-12-25")).toBe("Sexta-feira, 25 de Dezembro de 2026");
  });

  it("handles a full ISO datetime string by taking the date portion", () => {
    expect(formatDateBeautifully("2026-12-25T17:00:00.000Z")).toBe("Sexta-feira, 25 de Dezembro de 2026");
  });

  it("returns a placeholder for a missing date", () => {
    expect(formatDateBeautifully(undefined)).toBe("Data a definir");
  });

  it("returns the original string unchanged if it isn't in y-m-d shape", () => {
    expect(formatDateBeautifully("not-a-date")).toBe("not-a-date");
  });

  it("returns the original string unchanged when the date part doesn't split into exactly 3 segments", () => {
    expect(formatDateBeautifully("2026")).toBe("2026");
  });

  it("falls back to the raw string if parsing throws (defensive catch)", () => {
    // Bypass the type system to exercise the catch block: a non-string value
    // makes `.split` throw at runtime.
    expect(formatDateBeautifully(12345 as unknown as string)).toBe(12345 as unknown as string);
  });
});

describe("getGoogleCalendarUrl", () => {
  it("returns '#' when there is no event date", () => {
    expect(getGoogleCalendarUrl(invitationWithoutDate)).toBe("#");
  });

  it("builds a Google Calendar link with the couple's names and a 6-hour window", () => {
    const url = getGoogleCalendarUrl(baseInvitation);
    expect(url).toContain("https://calendar.google.com/calendar/render?action=TEMPLATE");
    expect(url).toContain(encodeURIComponent("Casamento de Ana & Bruno"));
    expect(url).toContain("dates=20261225T170000Z/20261225T230000Z");
    expect(url).toContain(`location=${encodeURIComponent("Maputo")}`);
  });
});

describe("getIcsUrl", () => {
  it("returns '#' when there is no event date", () => {
    expect(getIcsUrl(invitationWithoutDate)).toBe("#");
  });

  it("builds a data: URI containing a valid VEVENT block", () => {
    const url = getIcsUrl(baseInvitation);
    expect(url.startsWith("data:text/calendar;charset=utf-8,")).toBe(true);
    const decoded = decodeURIComponent(url.replace("data:text/calendar;charset=utf-8,", ""));
    expect(decoded).toContain("BEGIN:VEVENT");
    expect(decoded).toContain("SUMMARY:Casamento de Ana & Bruno");
    expect(decoded).toContain("DTSTART:20261225T170000Z");
    expect(decoded).toContain("DTEND:20261225T230000Z");
    expect(decoded).toContain(`UID:${baseInvitation.id}@vitana.rsvp`);
  });
});

describe("getOutlookUrl", () => {
  it("returns '#' when there is no event date", () => {
    expect(getOutlookUrl(invitationWithoutDate)).toBe("#");
  });

  it("builds an Outlook deep link with start/end datetimes (unlike the Google/ICS builders, these are not percent-encoded)", () => {
    const url = getOutlookUrl(baseInvitation);
    expect(url).toContain("https://outlook.live.com/calendar/0/deeplink/compose");
    expect(url).toContain("startdt=2026-12-25T17:00:00Z");
    expect(url).toContain("enddt=2026-12-25T23:00:00Z");
  });
});
