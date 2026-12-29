import { describe, expect, it } from "vitest";
import { eventName, invitationNames } from "./couple-names";
import { buildMonthGrid, countdownText } from "./invite-calendar";
import { calendarMessageVariants, defaultCalendarMessage } from "./date-utils";
import {
  anniversaryInvitationDefaults, anniversaryWords, changeAnniversaryYears, coverEventLabel, isAnniversary, isBirthday, isWedding, titleToDraw, validateInvitationTypeFields,
} from "./invitation-types";
import type { Invitation } from "./invitation-model";
import { newInvitation } from "./new-invitation";
import { startingTemplates } from "./onboarding-templates";
import { accountPlanCovers, extraDateProblem, planEventProblem } from "./plans";
import { switchTemplate } from "./template-setup";
import { templatesFor } from "./templates";
import {
  confirmedTemplate, declinedTemplate, infoTemplate, inviteTemplate, registryTemplate, reminderTemplate, thankYouTemplate,
} from "./whatsapp-templates";

const start = (templateId = "marfim", years: number | null = 1) =>
  anniversaryInvitationDefaults({ groomName: "Rui", brideName: "Ana", years, templateId }) as Partial<Invitation>;
const inv = { ...start(), slug: "rui-ana", eventDate: "2027-11-20" } as Invitation;
const guest = { id: "g1", name: "Marta", slug: "marta-x", count: 2 };

describe("a wedding anniversary", () => {
  it("is neither a wedding nor a birthday, but the couple's own", () => {
    expect([isAnniversary(inv), isWedding(inv), isBirthday(inv)]).toEqual([true, false, false]);
    expect(invitationNames(inv)).toBe("Rui & Ana");
    expect(eventName(inv)).toBe("1.º aniversário de casamento de Rui & Ana");
    expect(eventName({ ...inv, honoreeAge: null })).toBe("Aniversário de casamento de Rui & Ana");
    expect(templatesFor("anniversary")).toEqual(templatesFor("wedding"));
  });

  it("names the years, and the bodas everyone agrees on", () => {
    expect(anniversaryWords(1)).toEqual({ splashIntro: "Bodas de Papel", welcomeText: "Convidam-vos para celebrar", eventTitle: "1 Ano de Casados" });
    expect(anniversaryWords(25)).toMatchObject({ splashIntro: "Bodas de Prata", eventTitle: "25 Anos de Casados" });
    expect(anniversaryWords(7).splashIntro).toBe("Aniversário de Casamento");
    expect(anniversaryWords(null)).toMatchObject({ welcomeText: "Convidam-vos para o", eventTitle: "Aniversário de Casamento" });
  });

  it("says the years on the seal cover, whoever it's opened by", () => {
    const label = (honoreeAge: number | null, introShown?: boolean) => coverEventLabel({ type: "anniversary", honoreeAge }, introShown);
    expect([label(25), label(1), label(7), label(null)]).toEqual(["BODAS DE PRATA · 25 ANOS", "BODAS DE PAPEL · 1 ANO", "7 ANOS DE CASADOS", "ANIVERSÁRIO DE CASAMENTO"]);
    // The preview's tag already says the bodas.
    expect(label(25, true)).toBe("25 ANOS DE CASADOS");
    expect(coverEventLabel({ type: "wedding" })).toBe("O CASAMENTO DE");
  });

  it("breaks its title before «de Casados», and leaves a wedding's alone", () => {
    expect(titleToDraw({ type: "anniversary", eventTitle: "25 Anos de Casados" })).toBe("25 Anos de\u00A0Casados");
    expect(titleToDraw({ type: "wedding", eventTitle: "Festa de Casamento" })).toBe("Festa de Casamento");
  });

  it("never starts with a template's words about getting married", () => {
    for (const { id } of templatesFor("anniversary")) {
      const made = start(id);
      expect(made).toMatchObject({ type: "anniversary", templateId: id, showStory: false, showParents: false, eventTitle: "1 Ano de Casados", coupleTitle: "Voltávamos a Dizer Sim" });
      expect(JSON.stringify(made)).not.toMatch(/noiv|prometemos|Uma promessa|Convite de Casamento/i);
      // Nor when it changes template later.
      for (const other of templatesFor("anniversary")) {
        expect({ ...made, ...switchTemplate(made, other.id) }).toMatchObject({ message: made.message, coupleTitle: made.coupleTitle });
      }
    }
  });

  it("follows the years changed in Settings, and leaves what was typed", () => {
    expect(changeAnniversaryYears(inv, 10)).toEqual({
      honoreeAge: 10, splashIntro: "Bodas de Estanho", welcomeText: "Convidam-vos para celebrar", eventTitle: "10 Anos de Casados", title: "Rui & Ana, 10 anos de casados",
    });
    expect(changeAnniversaryYears({ ...inv, eventTitle: "A Nossa Festa" }, 10)).not.toHaveProperty("eventTitle");
  });

  it("is made by the wizard, open for answers until the day before", () => {
    const made = newInvitation({ type: "anniversary", brideName: " Ana ", groomName: "Rui", honoreeName: "", honoreePronoun: null, honoreeAge: "1", eventDate: "2099-11-20" }, "album");
    expect(made).toMatchObject({ type: "anniversary", brideName: "Ana", honoreeAge: 1, templateId: "album", title: "Rui & Ana, 1 ano de casados", rsvpDeadlineDate: "2099-11-19" });
    expect(startingTemplates({ type: "anniversary" }).first).toHaveLength(3);
  });

  it("is checked by the server and keeps its type", () => {
    expect(validateInvitationTypeFields({ type: "anniversary", honoreeAge: 1 })).toBeNull();
    expect(validateInvitationTypeFields({ type: "anniversary", honoreeAge: 0 })).toMatch(/anos de casados/);
    expect(validateInvitationTypeFields({ type: "wedding" }, "anniversary")).toMatch(/não pode ser mudado/);
  });

  it("counts down to the party, and its calendar entry announces no wedding", () => {
    expect(buildMonthGrid(inv.eventDate)?.day).toBe(20);
    expect(countdownText(3, !isWedding(inv))).toBe("Faltam 3 dias para a celebração");
    expect(defaultCalendarMessage(inv)).toContain("Aniversário de casamento de {{casal}}");
    expect(calendarMessageVariants(inv).map((v) => v.template).join()).not.toMatch(/💍 Casamento|vão casar/);
  });

  it("takes a wedding's or a birthday's plan, but isn't another date of the wedding", () => {
    for (const eventType of ["wedding", "birthday", null]) {
      expect(planEventProblem({ name: "X", eventType }, "anniversary")).toBeNull();
      expect(accountPlanCovers({ eventType, invitationLimit: 1, guestLimit: null }, { type: "anniversary", people: 10 }, 0)).toBe(true);
    }
    expect(planEventProblem({ name: "X", eventType: "wedding" }, "birthday")).not.toBeNull();
    const couple = { brideName: "Ana", groomName: "Rui" };
    expect(extraDateProblem({ id: "a", type: "wedding", ...couple }, { id: "b", type: "anniversary", ...couple }, false)).not.toBeNull();
    expect(extraDateProblem({ id: "a", type: "anniversary", ...couple }, { id: "b", type: "anniversary", ...couple }, false)).toBeNull();
  });
});

describe("its WhatsApp messages, on the birthday's approved templates", () => {
  it("invites in the couple's name", () => {
    const sent = inviteTemplate(inv, guest, "https://x.test/i");
    expect(sent.name).toBe("vitana_convite_aniversario");
    expect(sent.preview).toContain("Rui e Ana têm o prazer de o(a) convidar para o seu 1.º aniversário de casamento, no dia 20 de novembro de 2027");
    expect(sent.preview).toContain("18:00 · Festa");
  });

  it("reminds, answers and thanks without naming them twice", () => {
    expect(reminderTemplate(inv, guest).preview).toContain("convite de Rui e Ana para o 1.º aniversário de casamento, no dia");
    expect(thankYouTemplate(inv, guest).preview).toContain("Em nome de Rui e Ana, muito obrigado por ter vindo ao 1.º aniversário de casamento, no dia");
    expect(confirmedTemplate(inv, guest, 2).preview).toContain("presença no 1.º aniversário de casamento de Rui & Ana, no dia");
    expect(declinedTemplate(inv, guest).name).toBe("vitana_recusa_aniversario");
    expect(infoTemplate(inv, guest, "details", null).preview).toContain("Aproxima-se o 1.º aniversário de casamento de Rui & Ana");
  });

  it("has every variable filled, and no gift-list message", () => {
    for (const t of [inviteTemplate(inv, guest, "https://x.test/i"), reminderTemplate(inv, guest), confirmedTemplate(inv, guest, 2), declinedTemplate(inv, guest), thankYouTemplate(inv, guest)]) {
      expect(t.preview).not.toMatch(/\{\{|—|noivos/);
    }
    expect(registryTemplate({ ...inv, registryStore: "Casa das Loiças" }, guest)).toBeNull();
  });
});
