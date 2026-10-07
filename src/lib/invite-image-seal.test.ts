import { describe, it, expect } from "vitest";
import { buildSealInviteData as buildInviteImageData, dateTiles, isTableRevealed, MAX_IMAGE_MOMENTS, MAX_IMAGE_NOTE } from "./invite-image-seal";
import { type Invitation } from "@/lib/invitations";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";

const base: Invitation = {
  ...DEMO_INVITATIONS["demo-marfim"],
  slug: "sabado",
  groomName: "Tomás Nhantumbo",
  brideName: "Helena Sitoe",
  nameOrder: "groom-first",
  eventDate: "2027-10-09T09:00:00.000Z",
  showSeating: true,
  seatingRevealDate: undefined,
  showSeatMap: false,
};
const guest = { name: "  Família Mabote ", count: 3, slug: "familia-mabote-yeuejhjs" };
const now = new Date("2027-09-01T12:00:00Z");
const build = (inv: Partial<Invitation> = {}, table: { name: string; capacity: number; seated: number } | null = null) =>
  buildInviteImageData({ ...base, ...inv }, guest, { siteUrl: "https://tomas-helena.vitana.rsvp/", table, now });

describe("dateTiles", () => {
  it("splits the wedding day into weekday, day, month and year", () => {
    expect(dateTiles("2027-10-09T09:00:00.000Z")).toEqual({ weekday: "Sábado", day: "09", month: "Outubro", year: "2027" });
  });
  it("is null without a date", () => {
    expect(dateTiles(undefined)).toBeNull();
    expect(dateTiles("soon")).toBeNull();
  });
});

describe("isTableRevealed", () => {
  it("follows the seating reveal date, like the invite's table button", () => {
    expect(isTableRevealed({ showSeating: true }, now)).toBe(true);
    expect(isTableRevealed({ showSeating: true, seatingRevealDate: "2027-10-01T00:00:00Z" }, now)).toBe(false);
    expect(isTableRevealed({ showSeating: true, seatingRevealDate: "2027-08-01T00:00:00Z" }, now)).toBe(true);
    expect(isTableRevealed({ showSeating: false }, now)).toBe(false);
  });
});

describe("buildInviteImageData", () => {
  it("addresses the guest, with their party size and personal link", () => {
    const d = build();
    expect(d.guestName).toBe("Família Mabote");
    expect(d.partySize).toBe("Válido para 3 pessoas");
    expect(d.link).toBe("tomas-helena.vitana.rsvp/sabado/familia-mabote-yeuejhjs");
    expect(d.initials).toEqual(["T", "H"]);
    expect(d.names).toEqual(["Tomás", "Helena"]);
  });

  it("follows the couple's name order", () => {
    expect(build({ nameOrder: "bride-first" }).names).toEqual(["Helena", "Tomás"]);
  });

  it("lists the programme with each place and its directions, up to a limit", () => {
    const items = Array.from({ length: 6 }, (_, i) => ({ id: String(i), time: `1${i}:00`, title: `Momento ${i}`, location: `Local ${i}`, directions: i === 0 ? "perto do mercado" : undefined }));
    const d = build({ showProgram: true, programItems: items });
    expect(d.moments).toHaveLength(MAX_IMAGE_MOMENTS);
    expect(d.moments[0]).toEqual({ time: "10:00", title: "Momento 0", place: "Local 0 · perto do mercado" });
    expect(d.moreMoments).toBe(2);
    expect(build({ showProgram: false }).moments).toEqual([]);
  });

  it("only shows the table once guests can see it, and the seat map only when it's on", () => {
    const table = { name: "Alegria", capacity: 8, seated: 6 };
    expect(build({}, table).table).toEqual({ name: "Alegria", seats: undefined });
    expect(build({ showSeatMap: true }, table).table).toEqual({ name: "Alegria", seats: { capacity: 8, seated: 6, mine: 3 } });
    expect(build({ seatingRevealDate: "2027-10-01T00:00:00Z" }, table).table).toBeNull();
    expect(build({ showSeating: false }, table).table).toBeNull();
  });

  it("carries the verse and the couple's note when set, the note cut to fit", () => {
    const d = build({ verseText: " Tudo crê ", verseRef: "1 Cor 13:7", coupleNote: "x".repeat(300) });
    expect(d.verse).toEqual({ text: "Tudo crê", ref: "1 Cor 13:7" });
    expect(d.note).toHaveLength(MAX_IMAGE_NOTE);
    expect(d.note!.endsWith("…")).toBe(true);
    expect(build({ verseText: "  ", coupleNote: null }).verse).toBeNull();
  });

  it("says until when to confirm", () => {
    expect(build({ rsvpDeadlineDate: "2027-09-15T00:00:00.000Z" }).deadline).toBe("Confirme até 15 de setembro de 2027");
  });
});
