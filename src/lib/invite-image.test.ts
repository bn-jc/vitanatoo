import { describe, it, expect } from "vitest";
import { buildInviteImageData, invitePill, isTableRevealed, resolveInviteImageStyle, type InviteImageData } from "./invite-image";
import { buildRsvpCardData } from "./rsvp-card";
import { type Invitation } from "@/lib/invitations";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";

const base: Invitation = { ...DEMO_INVITATIONS.demo, slug: "sabado", showSeating: true, seatingRevealDate: undefined, rsvpCardStyle: "framed" };
const guest = { name: "Família Mabote", count: 3, slug: "familia-mabote-yeuejhjs" };
const now = new Date("2026-11-01T12:00:00Z");
type CardData = Extract<InviteImageData, { style: "card" }>;
const build = (inv: Partial<Invitation> = {}, tableName: string | null = null) =>
  buildInviteImageData({ ...base, ...inv }, guest, { siteUrl: "https://tomas-helena.vitana.rsvp/", table: tableName ? { name: tableName, capacity: 8, seated: 3 } : null, now }) as CardData;

describe("buildInviteImageData", () => {
  it("is the guest's confirmation card, as is — same photo, names, colours and programme", () => {
    expect(build().card).toEqual(buildRsvpCardData(base, { name: guest.name, count: 3 }, "framed"));
    expect(build({ rsvpCardStyle: "photo" }).card.style).toBe("photo");
    expect(build({ rsvpCardTheme: "dark" }).card).toEqual(buildRsvpCardData({ ...base, rsvpCardTheme: "dark" }, { name: guest.name, count: 3 }, "framed"));
  });

  it("uses the framed card for a style no longer offered (the old text-only one)", () => {
    expect(build({ rsvpCardStyle: "none" as never }).card.style).toBe("framed");
  });

  it("changes only the bottom: the invitation pill and where to confirm", () => {
    const { invite } = build();
    expect(invite.pill).toBe("Convite · válido para 3 pessoas");
    expect(invite.link).toBe("tomas-helena.vitana.rsvp/sabado/familia-mabote-yeuejhjs");
  });

  it("adds the table once guests can see it, and the RSVP deadline", () => {
    const deadline = { rsvpDeadlineDate: "2026-12-01T00:00:00.000Z" };
    expect(build(deadline, "Alegria").invite.details).toBe("Mesa Alegria · Confirme até 1 de dezembro de 2026");
    expect(build({ ...deadline, seatingRevealDate: "2026-12-10T00:00:00Z" }, "Alegria").invite.details).toBe("Confirme até 1 de dezembro de 2026");
    expect(build({ ...deadline, showSeating: false }, "Alegria").invite.details).not.toMatch(/Mesa/);
  });
});

describe("styles", () => {
  it("is the card style unless the couple picked the seal", () => {
    expect(resolveInviteImageStyle(undefined)).toBe("card");
    expect(resolveInviteImageStyle("poster")).toBe("card");
    expect(resolveInviteImageStyle("seal")).toBe("seal");
    expect(build().style).toBe("card");
    expect(buildInviteImageData({ ...base, inviteImageStyle: "seal" }, guest, { siteUrl: "https://x.rsvp", now }).style).toBe("seal");
  });

  it("lets the Settings preview ask for a style before it's saved", () => {
    expect(buildInviteImageData(base, guest, { siteUrl: "https://x.rsvp", now, style: "seal" }).style).toBe("seal");
  });
});

describe("invitePill", () => {
  it("speaks to one person or a party", () => {
    expect(invitePill(1)).toBe("Convite pessoal");
    expect(invitePill(4)).toBe("Convite · válido para 4 pessoas");
  });
});

describe("isTableRevealed", () => {
  it("follows the seating reveal date, like the invite's table button", () => {
    expect(isTableRevealed({ showSeating: true }, now)).toBe(true);
    expect(isTableRevealed({ showSeating: true, seatingRevealDate: "2026-12-01T00:00:00Z" }, now)).toBe(false);
    expect(isTableRevealed({ showSeating: false }, now)).toBe(false);
  });
});
