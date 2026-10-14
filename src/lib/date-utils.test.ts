import { describe, it, expect } from "vitest";
import {
  isSameUtcDay,
  formatDate,
  formatDateBeautifully,
  getGoogleCalendarUrl,
  getIcsUrl,
  getOutlookUrl,
  getPartySizeText,
  getShortPartySizeText,
  CALENDAR_MESSAGE_VARIANTS,
  CALENDAR_MESSAGE_PLACEHOLDERS,
} from "./date-utils";
import type { Guest, Invitation } from "@/lib/invitations";

const baseInvitation = {
  id: "inv1",
  brideName: "Ana",
  groomName: "Bruno",
  eventDate: "2026-12-25T17:00:00.000Z",
  location: "Maputo",
} as unknown as Invitation;

const invitationWithoutDate = { ...baseInvitation, eventDate: undefined } as unknown as Invitation;

const invitationWithProgram = {
  ...baseInvitation,
  showProgram: true,
  programItems: [
    { id: "p1", time: "16:00", title: "Cerimónia", location: "Igreja Central" },
    { id: "p2", time: "19:00", title: "Jantar", location: "" },
  ],
} as unknown as Invitation;

const guestOfThree = {
  id: "g1",
  count: 3,
  childrenCount: 1,
} as unknown as Guest;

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

describe("getPartySizeText", () => {
  it("returns null when there's no guest, or the guest's party is 1", () => {
    expect(getPartySizeText(null)).toBeNull();
    expect(getPartySizeText({ id: "g", count: 1 } as unknown as Guest)).toBeNull();
  });

  it("mentions children separately from adults", () => {
    expect(getPartySizeText(guestOfThree)).toBe(
      "Este convite é válido para 3 pessoas (2 adultos e 1 criança)."
    );
  });

  it("omits the adults/children breakdown when the whole party is adults", () => {
    expect(getPartySizeText({ id: "g", count: 2 } as unknown as Guest)).toBe(
      "Este convite é válido para 2 pessoas."
    );
  });
});

describe("getGoogleCalendarUrl", () => {
  it("returns '#' when there is no event date", () => {
    expect(getGoogleCalendarUrl(invitationWithoutDate)).toBe("#");
  });

  it("builds a Google Calendar link with the couple's names in groom + bride order and a 6-hour window", () => {
    const url = getGoogleCalendarUrl(baseInvitation);
    expect(url).toContain("https://calendar.google.com/calendar/render?action=TEMPLATE");
    expect(url).toContain(encodeURIComponent("Casamento de Bruno & Ana"));
    expect(url).toContain("dates=20261225T170000Z/20261225T230000Z");
    expect(url).toContain(`location=${encodeURIComponent("Maputo")}`);
  });

  it("says how many are coming when the guest confirmed for fewer", () => {
    const url = getGoogleCalendarUrl(invitationWithProgram, { ...guestOfThree, attendingCount: 2 });
    const details = decodeURIComponent(url.match(/details=([^&]*)/)![1]);
    expect(details).toContain("👥 Vêm 2 das 3 pessoas convidadas.");
    expect(details).not.toContain("válido para 3");
  });

  it("includes the guest's party size and the program schedule, joined with plain newlines, in the details when given", () => {
    const url = getGoogleCalendarUrl(invitationWithProgram, guestOfThree);
    const details = decodeURIComponent(url.match(/details=([^&]*)/)![1]);
    expect(details).toBe(
      "💍 Casamento de Bruno & Ana\nSexta-feira, 25 de Dezembro de 2026\n📍 Maputo\n\n" +
        "Convidamos-vos com todo o carinho para celebrarmos este dia especial convosco!\n\n" +
        "👥 Este convite é válido para 3 pessoas (2 adultos e 1 criança).\n\n" +
        "🗓️ Programa do Dia\n16:00 — Cerimónia (Igreja Central)\n19:00 — Jantar\n\n" +
        "🔗 Ver convite:"
    );
  });

  it("omits party size and schedule when no guest is given and the program is off", () => {
    const url = getGoogleCalendarUrl(baseInvitation);
    const details = decodeURIComponent(url.match(/details=([^&]*)/)![1]);
    expect(details).not.toContain("válido para");
    expect(details).not.toContain("Programa do Dia");
    // No stray blank paragraphs left behind by the empty {{convidados}}/{{programa}} placeholders.
    expect(details).not.toMatch(/\n{3,}/);
  });

  it("uses the owner's custom calendarMessage template instead of the default when set", () => {
    const inv = { ...baseInvitation, calendarMessage: "Vamos casar! {{casal}} vos espera em {{local}}. {{link}}" } as unknown as Invitation;
    const url = getGoogleCalendarUrl(inv);
    const details = decodeURIComponent(url.match(/details=([^&]*)/)![1]);
    expect(details).toBe("Vamos casar! Bruno & Ana vos espera em Maputo.");
  });

  it("fills {{link}} with the link it's given, and leaves it empty without one (on the server)", () => {
    const inv = { ...baseInvitation, calendarMessage: "{{casal}}: {{link}}" } as unknown as Invitation;
    const details = (url: string) => decodeURIComponent(url.match(/details=([^&]*)/)![1]);
    expect(details(getGoogleCalendarUrl(inv, null, "https://ana.vitana.rsvp/sabado/ana-qwertyui"))).toBe("Bruno & Ana: https://ana.vitana.rsvp/sabado/ana-qwertyui");
    expect(details(getGoogleCalendarUrl(inv))).toBe("Bruno & Ana:");
  });

  it("falls back to the default template when calendarMessage is blank/whitespace-only", () => {
    const inv = { ...baseInvitation, calendarMessage: "   " } as unknown as Invitation;
    const url = getGoogleCalendarUrl(inv);
    const details = decodeURIComponent(url.match(/details=([^&]*)/)![1]);
    expect(details).toContain("💍 Casamento de Bruno & Ana");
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
    expect(decoded).toContain("SUMMARY:Casamento de Bruno & Ana");
    expect(decoded).toContain("DTSTART:20261225T170000Z");
    expect(decoded).toContain("DTEND:20261225T230000Z");
    expect(decoded).toContain(`UID:${baseInvitation.id}@vitana.rsvp`);
  });

  it("RFC 5545-escapes commas/newlines in the DESCRIPTION and includes the dressed-up header, party size + schedule", () => {
    const url = getIcsUrl(invitationWithProgram, guestOfThree);
    const decoded = decodeURIComponent(url.replace("data:text/calendar;charset=utf-8,", ""));
    expect(decoded).toContain(
      "DESCRIPTION:💍 Casamento de Bruno & Ana\\nSexta-feira\\, 25 de Dezembro de 2026\\n📍 Maputo\\n\\nConvidamos-vos com todo o carinho para celebrarmos este dia especial convosco!\\n\\n👥 Este convite é válido para 3 pessoas (2 adultos e 1 criança).\\n\\n🗓️ Programa do Dia\\n16:00 — Cerimónia (Igreja Central)\\n19:00 — Jantar\\n\\n🔗 Ver convite:"
    );
  });
});

describe("getOutlookUrl", () => {
  it("returns '#' when there is no event date", () => {
    expect(getOutlookUrl(invitationWithoutDate)).toBe("#");
  });

  it("builds an Outlook deep link with the couple's names in groom + bride order and start/end datetimes (unlike the Google/ICS builders, these are not percent-encoded)", () => {
    const url = getOutlookUrl(baseInvitation);
    expect(url).toContain("https://outlook.live.com/calendar/0/deeplink/compose");
    expect(url).toContain(encodeURIComponent("Casamento de Bruno & Ana"));
    expect(url).toContain("startdt=2026-12-25T17:00:00Z");
    expect(url).toContain("enddt=2026-12-25T23:00:00Z");
  });

  it("joins lines with a CRLF + trailing space, since Outlook's deeplink parser collapses a bare newline", () => {
    const url = getOutlookUrl(invitationWithProgram, guestOfThree);
    const details = decodeURIComponent(url.match(/body=([^&]*)/)![1]);
    expect(details).toContain("💍 Casamento de Bruno & Ana\r\n Sexta-feira, 25 de Dezembro de 2026\r\n 📍 Maputo");
    expect(details).toContain("🗓️ Programa do Dia\r\n 16:00 — Cerimónia (Igreja Central)\r\n 19:00 — Jantar");
    expect(details).not.toMatch(/[^\r]\n/);
  });
});

describe("CALENDAR_MESSAGE_VARIANTS", () => {
  it("every variant's template uses only placeholders CALENDAR_MESSAGE_PLACEHOLDERS documents", () => {
    const knownTokens = new Set<string>(CALENDAR_MESSAGE_PLACEHOLDERS.map((p) => p.token));
    for (const variant of CALENDAR_MESSAGE_VARIANTS) {
      const usedTokens = variant.template.match(/\{\{\w+\}\}/g) || [];
      for (const token of usedTokens) {
        expect(knownTokens.has(token), `${variant.id} uses undocumented placeholder ${token}`).toBe(true);
      }
    }
  });

  it("every variant renders cleanly through getGoogleCalendarUrl when selected as the owner's calendarMessage", () => {
    for (const variant of CALENDAR_MESSAGE_VARIANTS) {
      const inv = { ...invitationWithProgram, calendarMessage: variant.template } as unknown as Invitation;
      const url = getGoogleCalendarUrl(inv, guestOfThree);
      const details = decodeURIComponent(url.match(/details=([^&]*)/)![1]);
      expect(details).toContain("Bruno & Ana");
      expect(details).not.toContain("{{");
    }
  });
});

describe("getShortPartySizeText", () => {
  it("returns null for no count or a party of 1", () => {
    expect(getShortPartySizeText(undefined)).toBeNull();
    expect(getShortPartySizeText(0)).toBeNull();
    expect(getShortPartySizeText(1)).toBeNull();
  });

  it("gives the party size for 2 or more", () => {
    expect(getShortPartySizeText(3)).toBe("Válido para 3 pessoas");
  });
});

describe("isSameUtcDay", () => {
  it("compares UTC calendar days, ignoring the time", () => {
    expect(isSameUtcDay(new Date("2026-06-15T00:00:00Z"), new Date("2026-06-15T23:59:59Z"))).toBe(true);
    expect(isSameUtcDay(new Date("2026-06-15T23:59:59Z"), new Date("2026-06-16T00:00:00Z"))).toBe(false);
  });
});
