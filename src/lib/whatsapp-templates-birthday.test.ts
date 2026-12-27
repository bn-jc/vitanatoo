import { describe, it, expect } from "vitest";
import {
  META_TEMPLATE_NAMES, TEMPLATE_BODIES, birthdayOccasion, birthdayProgramme, formatInviteDay, hostsClause, invitationOccasion, onBehalfOf, chooseGuestTemplate, confirmedTemplate, declinedTemplate,
  infoTemplate, inviteTemplate, registryTemplate, reminderTemplate, thankYouTemplate,
} from "./whatsapp-templates";

const inv = {
  type: "birthday", slug: "aniversario-da-ayla", honoreeName: "Ayla", honoreePronoun: "ela", honoreeAge: 1,
  hostsLine: "Os pais da Ayla", brideName: "", groomName: "", eventDate: "2026-12-20T00:00:00.000Z", rsvpDeadlineDate: "2026-12-19T00:00:00.000Z",
  location: "Jardim da Casa, Maputo", registryStore: "Loja X",
  programItems: [{ id: "1", time: "15:00", title: "Festa", location: "Jardim da Casa, Maputo" }],
};
const guest = { id: "g1", name: "Rui", slug: "rui-abcdefgh", count: 2 };
const link = "https://ayla.vitana.rsvp/aniversario-da-ayla/rui-abcdefgh";

describe("birthday WhatsApp templates", () => {
  const sent = [
    inviteTemplate(inv, guest, link),
    reminderTemplate(inv, guest),
    confirmedTemplate(inv, guest, 2),
    declinedTemplate(inv, guest),
    thankYouTemplate(inv, guest),
  ];

  it("go as the birthday's own templates", () => {
    expect(sent.map((t) => t.name)).toEqual([
      "vitana_convite_aniversario_2", "vitana_lembrete_aniversario", "vitana_confirmacao_aniversario",
      "vitana_recusa_aniversario", "vitana_agradecimento_aniversario",
    ]);
  });

  it("never mention a wedding, and fill in every variable", () => {
    for (const t of [...sent, infoTemplate(inv, guest, "table", "Mesa 3"), infoTemplate(inv, guest, "details", null)]) {
      expect(t.preview).not.toMatch(/casamento|noiv|casal/i);
      expect(t.preview).not.toMatch(/\{\{/);
      for (const value of Object.values(t.params)) expect(value.trim()).not.toBe("");
    }
  });

  it("name the party with the age when there is one", () => {
    expect(birthdayOccasion(inv)).toBe("1.º aniversário da Ayla");
    expect(birthdayOccasion({ ...inv, honoreeAge: null, honoreePronoun: "ele", honoreeName: "Rui" })).toBe("aniversário do Rui");
    expect(sent[0].preview).toContain("Os pais da Ayla têm o prazer de o(a) convidar para o 1.º aniversário da Ayla");
    expect(sent[2].preview).toContain("presença no 1.º aniversário da Ayla");
  });

  it("say who invites, with the right \"de\" for whatever the owner typed", () => {
    expect(onBehalfOf(inv)).toBe("dos pais da Ayla");
    expect(onBehalfOf({ ...inv, hostsLine: "A avó Maria" })).toBe("da avó Maria");
    expect(onBehalfOf({ ...inv, hostsLine: "O Rui" })).toBe("do Rui");
    expect(onBehalfOf({ ...inv, hostsLine: "As tias" })).toBe("das tias");
    expect(onBehalfOf({ ...inv, hostsLine: "Joana e Rui" })).toBe("de Joana e Rui");
    expect(onBehalfOf({ ...inv, hostsLine: "  " })).toBe("da família da Ayla");
    expect(onBehalfOf({ ...inv, hostsLine: null, honoreePronoun: "ele", honoreeName: "Rui" })).toBe("da família do Rui");
    expect(sent[1].preview).toContain("resposta ao convite dos pais da Ayla para o 1.º aniversário da Ayla");
    expect(sent[4].preview).toContain("Em nome dos pais da Ayla, muito obrigado por ter vindo");
  });

  it("name the hosts with the verb that agrees with them", () => {
    expect(hostsClause({ ...inv, hostsLine: "Luísa e Benjamim" })).toBe("Luísa e Benjamim têm");
    expect(hostsClause({ ...inv, hostsLine: "Luísa & Benjamim" })).toBe("Luísa e Benjamim têm");
    expect(hostsClause({ ...inv, hostsLine: "os pais da Ayla" })).toBe("Os pais da Ayla têm");
    expect(hostsClause({ ...inv, hostsLine: "Luísa" })).toBe("Luísa tem");
    expect(hostsClause({ ...inv, hostsLine: "A família Chambule" })).toBe("A família Chambule tem");
    expect(hostsClause({ ...inv, hostsLine: null })).toBe("Os familiares da Ayla têm");
  });

  it("let the honoree invite to their own birthday", () => {
    const luisa = { ...inv, honoreeName: "Luísa", honoreePronoun: "ela", honoreeAge: 40, honoreeRelation: "proprio", hostsLine: null };
    expect(inviteTemplate(luisa, guest, link).preview).toContain("Luísa tem o prazer de o(a) convidar para o seu 40.º aniversário, no domingo, dia 20 de dezembro de 2026.");
    expect(invitationOccasion({ ...luisa, honoreeAge: null })).toBe("seu aniversário");
    expect(onBehalfOf(luisa)).toBe("da Luísa");
    // Others can invite with them.
    expect(hostsClause({ ...luisa, hostsLine: "Luísa e Benjamim" })).toBe("Luísa e Benjamim têm");
  });

  it("let one spouse invite to the other's birthday", () => {
    const benjamim = { ...inv, honoreeName: "Benjamim", honoreePronoun: "ele", honoreeAge: 40, honoreeRelation: "conjuge", hostsLine: "Luísa" };
    expect(inviteTemplate(benjamim, guest, link).preview).toContain("Luísa tem o prazer de o(a) convidar para o 40.º aniversário do seu marido Benjamim");
    expect(invitationOccasion({ ...benjamim, honoreePronoun: "ela", honoreeName: "Luísa" })).toBe("40.º aniversário da sua esposa Luísa");
  });

  it("say who the honoree is to the hosts in the invitation, when the owner chose it", () => {
    const elon = { ...inv, honoreeName: "Elon Chambule", honoreePronoun: "ele", honoreeAge: 1, honoreeRelation: "filho", hostsLine: "Luísa e Benjamim" };
    expect(invitationOccasion(elon)).toBe("1.º aniversário do seu filho Elon Chambule");
    expect(invitationOccasion({ ...elon, honoreePronoun: "ela", honoreeName: "Ayla", honoreeRelation: "neto" })).toBe("1.º aniversário da sua neta Ayla");
    expect(invitationOccasion({ ...elon, honoreeRelation: null })).toBe("1.º aniversário do Elon Chambule");
    expect(inviteTemplate(elon, guest, link).preview).toContain("Luísa e Benjamim têm o prazer de o(a) convidar para o 1.º aniversário do seu filho Elon Chambule, no domingo, dia 20 de dezembro de 2026.");
    // Only the invitation: elsewhere "seu" could read as the guest's.
    expect(reminderTemplate(elon, guest).preview).toContain("ao convite de Luísa e Benjamim para o 1.º aniversário do Elon Chambule");
  });

  it("say the invitation's day with the \"no\" or \"na\" its weekday takes", () => {
    expect(formatInviteDay("2027-02-06T00:00:00.000Z")).toBe("no sábado, dia 6 de fevereiro de 2027");
    expect(formatInviteDay("2027-02-07")).toBe("no domingo, dia 7 de fevereiro de 2027");
    expect(formatInviteDay("2027-02-05")).toBe("na sexta-feira, dia 5 de fevereiro de 2027");
    expect(formatInviteDay(null)).toBe("em data a anunciar");
    // The other birthday templates already approved still say "no dia" themselves.
    expect(sent[1].preview).toContain("no dia domingo, 20 de dezembro de 2026");
  });

  it("put the programme on one line, without padding a short one", () => {
    expect(sent[0].params.programa).toBe("15:00 · Festa: https://www.google.com/maps/search/?api=1&query=Jardim%20da%20Casa%2C%20Maputo");
    expect(sent[0].preview).not.toContain("Mais detalhes");
    const two = { ...inv, programItems: [...inv.programItems, { id: "2", time: "17:00", title: "Bolo", location: "" }] };
    expect(birthdayProgramme(two, link)).toMatch(/Festa: .+ \| 17:00 · Bolo$/);
    expect(birthdayProgramme({ ...inv, programItems: [], location: "" }, link)).toBe(`Todos os detalhes no seu convite: ${link}`);
  });

  it("keep the wedding's buttons and images", () => {
    expect(sent[0]).toMatchObject({ imageHeader: true, quickReplies: ["rsvp:g1:CONFIRMED", "rsvp:g1:DECLINED"], urlSuffix: "aniversario-da-ayla/rui-abcdefgh" });
    expect(sent[1].quickReplies).toHaveLength(2);
    expect(sent[2].imageHeader).toBe(true);
  });

  it("have no gift-list message", () => {
    expect(registryTemplate(inv, guest)).toBeNull();
  });

  it("are picked by chooseGuestTemplate like a wedding's", () => {
    const pick = (status: string, reached: boolean) =>
      chooseGuestTemplate(inv, { ...guest, status }, { reached, tableName: null, inviteLink: link })?.name;
    expect(pick("PENDING", false)).toBe("vitana_convite_aniversario_2");
    expect(pick("PENDING", true)).toBe("vitana_lembrete_aniversario");
    expect(pick("CONFIRMED", true)).toBe(META_TEMPLATE_NAMES.info);
  });
});

describe("every template body, as submitted to Meta", () => {
  it("neither starts nor ends with a variable", () => {
    for (const body of Object.values(TEMPLATE_BODIES)) {
      expect(body.trimStart().startsWith("{{")).toBe(false);
      expect(body.trimEnd().endsWith("}}")).toBe(false);
    }
  });
});
