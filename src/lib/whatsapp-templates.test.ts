import { describe, it, expect } from "vitest";
import {
  canReceiveRegistryMessage,
  cleanParam,
  confirmedTemplate,
  declinedTemplate,
  formatTemplateDate,
  formatTemplateDeadline,
  infoTemplate,
  inviteTemplate,
  parseRsvpButtonPayload,
  programMoments,
  registryTemplate,
  reminderTemplate,
  rsvpButtonPayload,
  thankYouTemplate,
  TABLE_NOT_REVEALED,
  type TemplateInvitation,
} from "./whatsapp-templates";

const PROGRAM = [
  { id: "1", time: "9:00", title: "Cerimónia Religiosa", location: "Igreja do Nazareno de Bagamoio", map: "https://maps.app.goo.gl/eep7w3nddt1JrpPA8" },
  { id: "2", time: "13:30", title: "Cerimónia Civil", location: "Salão de evento Eyzen", map: "https://maps.app.goo.gl/nENwinwoVjpFQZUw6" },
  { id: "3", time: "15:00", title: "Copo de Água", location: "Salão de evento Eyzen", map: "https://maps.app.goo.gl/nENwinwoVjpFQZUw6" },
];

const INV: TemplateInvitation = {
  slug: "sabado",
  groomName: "Benjamim Chambule",
  brideName: "Luísa Simbine",
  nameOrder: "bride-first",
  eventDate: new Date("2026-11-28T00:00:00.000Z"),
  rsvpDeadlineDate: new Date("2026-11-14T00:00:00.000Z"),
  showProgram: true,
  programItems: JSON.stringify(PROGRAM),
};

const GUEST = { id: "g1", name: "Felix Machango", slug: "felix-machango-ltshpjfj", count: 1 };
const LINK = "https://luyben.vitana.rsvp/sabado/felix-machango-ltshpjfj";

describe("inviteTemplate", () => {
  it("fills the invitation the way it was submitted to Meta", () => {
    const t = inviteTemplate(INV, GUEST, LINK);
    expect(t.name).toBe("vitana_convite_casamento");
    expect(t.imageHeader).toBe(true);
    expect(t.params).toEqual({
      nome: "Felix Machango",
      casal: "Luísa Simbine & Benjamim Chambule",
      data: "28 de novembro de 2026 (sábado)",
      pessoas: "1 pessoa",
      momento_1: "9:00 · Cerimónia Religiosa: https://maps.app.goo.gl/eep7w3nddt1JrpPA8",
      momento_2: "13:30 · Cerimónia Civil: https://maps.app.goo.gl/nENwinwoVjpFQZUw6",
      momento_3: "15:00 · Copo de Água: https://maps.app.goo.gl/nENwinwoVjpFQZUw6",
      prazo: "14 de novembro",
    });
    expect(t.quickReplies).toEqual(["rsvp:g1:CONFIRMED", "rsvp:g1:DECLINED"]);
    expect(t.urlSuffix).toBe("sabado/felix-machango-ltshpjfj");
  });

  it("previews the body as the guest reads it", () => {
    const { preview } = inviteTemplate(INV, { ...GUEST, count: 3 }, LINK);
    expect(preview).toContain("Estimado(a) Felix Machango,");
    expect(preview).toContain("Este convite é válido para 3 pessoas.");
    expect(preview).toContain("– 9:00 · Cerimónia Religiosa: https://maps.app.goo.gl/eep7w3nddt1JrpPA8");
    expect(preview).not.toContain("{{");
  });

  it("accepts the programme already parsed", () => {
    const t = inviteTemplate({ ...INV, programItems: PROGRAM }, GUEST, LINK);
    expect(t.params.momento_3).toContain("Copo de Água");
  });
});

describe("programMoments", () => {
  it("searches Google Maps for a place with no saved link", () => {
    const [first] = programMoments({ programItems: [{ id: "1", time: "10:00", title: "Cerimónia", location: "Sé de Maputo" }] }, LINK);
    expect(first).toBe("10:00 · Cerimónia: https://www.google.com/maps/search/?api=1&query=S%C3%A9%20de%20Maputo");
  });

  it("points the lines it has no moment for at the invitation", () => {
    const lines = programMoments({ programItems: [PROGRAM[0]] }, LINK);
    expect(lines[1]).toBe(`Mais detalhes no seu convite: ${LINK}`);
    expect(lines[2]).toBe(`Mais detalhes no seu convite: ${LINK}`);
  });

  it("puts a fourth moment and beyond on the last line", () => {
    const extra = { id: "4", time: "19:00", title: "Festa", location: "Salão de evento Eyzen", map: "https://maps.app.goo.gl/x" };
    const lines = programMoments({ programItems: [...PROGRAM, extra] }, LINK);
    expect(lines[2]).toBe("15:00 · Copo de Água: https://maps.app.goo.gl/nENwinwoVjpFQZUw6 | 19:00 · Festa: https://maps.app.goo.gl/x");
  });

  it("falls back to the invitation's own location when there's no programme", () => {
    const [first] = programMoments({ showProgram: false, programItems: PROGRAM, location: "Quinta X" }, LINK);
    expect(first).toBe("Local: Quinta X: https://www.google.com/maps/search/?api=1&query=Quinta%20X");
  });
});

describe("cleanParam", () => {
  it("keeps a value on one line and never empty, as Meta requires", () => {
    expect(cleanParam("Ana\n\nSilva\t  e   filhos")).toBe("Ana Silva e filhos");
    expect(cleanParam("   ")).toBe("—");
    expect(cleanParam(null)).toBe("—");
  });
});

describe("dates", () => {
  it("writes the wedding date in lowercase European Portuguese", () => {
    expect(formatTemplateDate("2026-11-28T00:00:00.000Z")).toBe("28 de novembro de 2026 (sábado)");
    expect(formatTemplateDate(null)).toBe("a anunciar");
  });

  it("gives the deadline as day and month, or the eve of the wedding without any date", () => {
    expect(formatTemplateDeadline(INV)).toBe("14 de novembro");
    expect(formatTemplateDeadline({})).toBe("à véspera do casamento");
  });
});

describe("button payloads", () => {
  it("round-trips the guest and the answer", () => {
    expect(parseRsvpButtonPayload(rsvpButtonPayload("cmx123", "DECLINED"))).toEqual({ guestId: "cmx123", answer: "DECLINED" });
  });

  it("rejects anything else", () => {
    expect(parseRsvpButtonPayload("rsvp:g1:MAYBE")).toBeNull();
    expect(parseRsvpButtonPayload("Confirmo a minha presença")).toBeNull();
    expect(parseRsvpButtonPayload(undefined)).toBeNull();
  });
});

describe("the other templates", () => {
  it("reminder: buttons, no image", () => {
    const t = reminderTemplate(INV, GUEST);
    expect(t).toMatchObject({ name: "vitana_lembrete_convite", imageHeader: false, quickReplies: ["rsvp:g1:CONFIRMED", "rsvp:g1:DECLINED"] });
    expect(t.params).toEqual({ nome: "Felix Machango", casal: "Luísa Simbine & Benjamim Chambule", data: "28 de novembro de 2026 (sábado)", prazo: "14 de novembro" });
  });

  it("info: the table once revealed, else 'será revelada em breve'", () => {
    expect(infoTemplate(INV, GUEST, "table", "Citrino").params).toEqual({
      nome: "Felix Machango",
      mensagem: "Informamos que o mapa de mesas do casamento de Luísa Simbine & Benjamim Chambule já se encontra disponível.",
      mesa: "Citrino",
    });
    const details = infoTemplate(INV, GUEST, "details", null);
    expect(details.params.mesa).toBe(TABLE_NOT_REVEALED);
    expect(details.params.mensagem).toContain("Aproxima-se o casamento");
    expect(details.quickReplies).toBeUndefined();
  });

  it("confirmation: image header, the people coming", () => {
    const t = confirmedTemplate(INV, GUEST, 2);
    expect(t).toMatchObject({ name: "vitana_confirmacao_presenca", imageHeader: true, urlSuffix: "sabado/felix-machango-ltshpjfj" });
    expect(t.params.pessoas).toBe("2 pessoas");
  });

  it("refusal and thank-you", () => {
    expect(declinedTemplate(INV, GUEST).params.prazo).toBe("14 de novembro");
    expect(thankYouTemplate(INV, GUEST)).toMatchObject({ name: "vitana_agradecimento", params: { nome: "Felix Machango", casal: "Luísa Simbine & Benjamim Chambule", data: "28 de novembro de 2026 (sábado)" } });
  });
});

describe("registryTemplate", () => {
  it("names the shop and the couple, with the invite button", () => {
    const t = registryTemplate({ ...INV, registryStore: "  CASA DAS LOIÇAS " }, GUEST);
    expect(t).toMatchObject({
      name: "vitana_lista_presentes",
      imageHeader: false,
      urlSuffix: "sabado/felix-machango-ltshpjfj",
      params: { nome: "Felix Machango", casal: "Luísa Simbine & Benjamim Chambule", data: "28 de novembro de 2026 (sábado)", loja: "CASA DAS LOIÇAS" },
    });
    expect(t?.quickReplies).toBeUndefined();
    expect(t?.preview).toMatch(/^Estimado\(a\) Felix Machango,/);
    expect(t?.preview).toContain("Informamos que a lista de presentes do casamento de Luísa Simbine & Benjamim Chambule, que terá lugar no dia 28 de novembro de 2026 (sábado), já se encontra disponível na CASA DAS LOIÇAS, em nome dos noivos.");
    expect(t?.preview).toMatch(/Com os melhores cumprimentos\.$/);
    expect(t?.preview).not.toMatch(/\{\{/);
  });

  it("is null without a shop", () => {
    expect(registryTemplate(INV, GUEST)).toBeNull();
    expect(registryTemplate({ ...INV, registryStore: "   " }, GUEST)).toBeNull();
  });

  it("goes to guests who confirmed or were already reached, never before the invitation", () => {
    expect(canReceiveRegistryMessage({ status: "CONFIRMED" }, false)).toBe(true);
    expect(canReceiveRegistryMessage({ status: "PENDING" }, true)).toBe(true);
    expect(canReceiveRegistryMessage({ status: "PENDING" }, false)).toBe(false);
    expect(canReceiveRegistryMessage({ status: "DECLINED" }, true)).toBe(false);
  });
});
