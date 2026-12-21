import { describe, it, expect } from "vitest";
import {
  ageLabel, birthdayInvitationDefaults, birthdayRsvpDeadline, birthdayTextFixes, forHonoree, guestbookEmojis, invitationType, isBirthday,
  ofHonoree, validateInvitationTypeFields, BIRTHDAY_EMOJIS, WEDDING_EMOJIS,
} from "./invitation-types";
import { coupleInitials, eventName, formatCoupleFirstNames, invitationNames, inviteTitle } from "./couple-names";

describe("invitationType", () => {
  it("reads a missing or unknown type as a wedding, so existing invitations don't change", () => {
    expect(invitationType({})).toBe("wedding");
    expect(invitationType({ type: null })).toBe("wedding");
    expect(invitationType({ type: "party" })).toBe("wedding");
    expect(invitationType(null)).toBe("wedding");
    expect(invitationType({ type: "birthday" })).toBe("birthday");
    expect(isBirthday({ type: "birthday" })).toBe(true);
    expect(isBirthday({ type: "wedding" })).toBe(false);
  });
});

describe("birthday wording", () => {
  it("says how old, in singular and plural", () => {
    expect(ageLabel(1)).toBe("1 ano");
    expect(ageLabel(40)).toBe("40 anos");
    expect(ageLabel(null)).toBe("");
    expect(ageLabel(0)).toBe("");
    expect(ageLabel(1.5)).toBe("");
  });

  it("uses da/do/de and para a/para o by pronoun", () => {
    expect(ofHonoree({ honoreeName: "Ayla", honoreePronoun: "ela" })).toBe("da Ayla");
    expect(ofHonoree({ honoreeName: "Rui", honoreePronoun: "ele" })).toBe("do Rui");
    expect(ofHonoree({ honoreeName: "Ayla" })).toBe("de Ayla");
    expect(ofHonoree({ honoreeName: "  " })).toBe("");
    expect(forHonoree({ honoreeName: "Ayla", honoreePronoun: "ela" })).toBe("para a Ayla");
    expect(forHonoree({ honoreeName: "Rui", honoreePronoun: "ele" })).toBe("para o Rui");
  });

  it("gives the mural its own emoji row per type", () => {
    expect(guestbookEmojis("birthday")).toBe(BIRTHDAY_EMOJIS);
    expect(guestbookEmojis("wedding")).toBe(WEDDING_EMOJIS);
  });
});

describe("names on a birthday invitation", () => {
  const ayla = { type: "birthday", honoreeName: "Ayla Chambule", honoreePronoun: "ela", groomName: "", brideName: "" };

  it("names the birthday person wherever a wedding names the couple", () => {
    expect(invitationNames(ayla)).toBe("Ayla Chambule");
    expect(formatCoupleFirstNames(ayla)).toBe("Ayla");
    expect(coupleInitials(ayla)).toEqual(["A"]);
    expect(eventName(ayla)).toBe("Aniversário da Ayla");
    expect(inviteTitle(ayla)).toBe("Aniversário da Ayla");
    expect(inviteTitle({ ...ayla, shareTitle: "Festa da Ayla" })).toBe("Festa da Ayla");
  });

  it("leaves a wedding's names exactly as before", () => {
    const wedding = { groomName: "Tomás", brideName: "Helena", nameOrder: "bride-first" };
    expect(invitationNames(wedding)).toBe("Helena & Tomás");
    expect(eventName(wedding)).toBe("Casamento de Helena & Tomás");
    expect(inviteTitle(wedding)).toBe("Casamento de Helena & Tomás");
  });
});

describe("birthdayInvitationDefaults", () => {
  it("starts a birthday with its own wording and without the wedding sections", () => {
    const d = birthdayInvitationDefaults({ honoreeName: " Ayla ", honoreePronoun: "ela", honoreeAge: 1, hostsLine: "Os pais da Ayla" });
    expect(d).toMatchObject({
      type: "birthday", honoreeName: "Ayla", honoreeAge: 1, hostsLine: "Os pais da Ayla",
      title: "Aniversário da Ayla", messagesTitle: "Mensagens para a Ayla", splashButton: "Abrir o convite",
      brideName: "", groomName: "", showParents: false, showStory: false, showRegistry: false, showSeating: false,
      requireMessageModeration: true, templateId: "festa",
    });
  });

  it("drops an invalid age and a blank hosts line", () => {
    const d = birthdayInvitationDefaults({ honoreeName: "Rui", honoreePronoun: "ele", honoreeAge: 0, hostsLine: "  " });
    expect(d.honoreeAge).toBeNull();
    expect(d.hostsLine).toBeNull();
  });
});

describe("validateInvitationTypeFields", () => {
  it("accepts a new birthday and tidies its texts", () => {
    const data: Record<string, unknown> = { type: "birthday", honoreeName: " Ayla ", honoreePronoun: "ela", honoreeAge: 1, hostsLine: " " };
    expect(validateInvitationTypeFields(data)).toBeNull();
    expect(data.honoreeName).toBe("Ayla");
    expect(data.hostsLine).toBeNull();
  });

  it("needs the birthday person's name", () => {
    expect(validateInvitationTypeFields({ type: "birthday" })).toMatch(/nome/);
    expect(validateInvitationTypeFields({ honoreeName: "" }, "birthday")).toMatch(/nome/);
    // Saving other fields of a birthday doesn't need the name again.
    expect(validateInvitationTypeFields({ title: "x" }, "birthday")).toBeNull();
  });

  it("refuses unknown types, pronouns and ages, and too-long texts", () => {
    expect(validateInvitationTypeFields({ type: "party" })).toMatch(/Tipo/);
    expect(validateInvitationTypeFields({ type: "birthday", honoreeName: "A", honoreePronoun: "eles" })).toMatch(/ela/);
    expect(validateInvitationTypeFields({ type: "birthday", honoreeName: "A", honoreeAge: 0 })).toMatch(/idade/);
    expect(validateInvitationTypeFields({ type: "birthday", honoreeName: "A", honoreeAge: "3" })).toMatch(/idade/);
    expect(validateInvitationTypeFields({ type: "birthday", honoreeName: "A".repeat(61) })).toMatch(/60/);
    expect(validateInvitationTypeFields({ type: "birthday", honoreeName: "A", hostsLine: "B".repeat(81) })).toMatch(/80/);
  });

  it("keeps a saved invitation's type", () => {
    expect(validateInvitationTypeFields({ type: "birthday" }, "wedding")).toMatch(/não pode ser mudado/);
    expect(validateInvitationTypeFields({ type: "wedding" }, "wedding")).toBeNull();
  });

  it("leaves a wedding without birthday fields alone", () => {
    expect(validateInvitationTypeFields({ title: "Casamento" })).toBeNull();
  });
});

describe("birthdayRsvpDeadline", () => {
  const today = new Date("2026-12-16T10:00:00Z");
  it("is the day before the party", () => {
    expect(birthdayRsvpDeadline("2026-12-20", today)).toBe("2026-12-19");
    expect(birthdayRsvpDeadline("2027-01-01", today)).toBe("2026-12-31");
  });
  it("is never a day already gone", () => {
    expect(birthdayRsvpDeadline("2026-12-16", today)).toBe("2026-12-16");
    expect(birthdayRsvpDeadline("2026-12-17", today)).toBe("2026-12-16");
  });
});

describe("birthdayTextFixes", () => {
  const ayla = { type: "birthday", honoreeName: "Ayla Chambule", honoreePronoun: "ela" };

  it("replaces the database's wedding defaults with the birthday's wording", () => {
    expect(birthdayTextFixes({ ...ayla, eventTitle: "Casamento", splashIntro: "Convite de Casamento", welcomeText: "Convidam vos ao" })).toEqual({
      eventTitle: "Ayla",
      splashIntro: "Convite de Aniversário",
      welcomeText: "Convidamos para o aniversário da",
    });
  });

  it("fills blank or missing texts, the same as a new birthday starts", () => {
    const start = birthdayInvitationDefaults({ honoreeName: "Ayla Chambule", honoreePronoun: "ela" });
    expect(birthdayTextFixes({ ...ayla, eventTitle: "  " })).toEqual({
      eventTitle: start.eventTitle, splashIntro: start.splashIntro, welcomeText: start.welcomeText,
    });
  });

  it("keeps what the owner wrote", () => {
    expect(birthdayTextFixes({ ...ayla, eventTitle: "Festa da Ayla", splashIntro: "Vem festejar", welcomeText: "Olá" })).toEqual({});
  });

  it("never touches a wedding", () => {
    expect(birthdayTextFixes({ type: "wedding", eventTitle: "", splashIntro: "" })).toEqual({});
    expect(birthdayTextFixes({ eventTitle: "Casamento" })).toEqual({});
  });
});
