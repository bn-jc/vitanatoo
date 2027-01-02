import { describe, expect, it } from "vitest";
import type { Invitation } from "@/lib/invitations";
import { publishDescription } from "./publish-confirm";

const inv = { id: "i", type: "wedding", status: "DRAFT", brideName: "Lurdes", groomName: "Amílcar", nameOrder: "groom-first", eventDate: "2030-09-04T00:00:00.000Z" } as unknown as Invitation;

describe("publishDescription", () => {
  it("shows the names it fixes, and doesn't promise a way back", () => {
    const said = publishDescription(inv, "platform");
    expect(said.lasting).toEqual({ value: "Amílcar & Lurdes", text: "Os nomes estão certos? Depois de publicar já não os pode mudar." });
    expect(said.description).not.toContain("rascunho");
    const party = { ...inv, type: "birthday", honoreeName: "Benjamim", brideName: "", groomName: "" } as Invitation;
    expect(publishDescription(party, "platform").lasting).toMatchObject({ value: "Benjamim", text: expect.stringMatching(/^O nome está certo\?/) });
  });

  it("says it can go back to a draft where names stay open", () => {
    for (const said of [publishDescription(inv, "couple"), publishDescription({ ...inv, oldTerms: true } as Invitation, "platform")]) {
      expect(said.lasting).toBeUndefined();
      expect(said.description).toContain("Pode voltar a rascunho");
    }
  });

  it("says the link gets fixed, only where and when it does", () => {
    expect(publishDescription(inv, "platform").description).toContain("O endereço do convite");
    expect(publishDescription({ ...inv, publishedAt: "2030-01-01T00:00:00.000Z" } as Invitation, "platform").description).not.toContain("O endereço");
    expect(publishDescription(inv, "couple").description).not.toContain("O endereço");
  });

  it("shows the hours and place guests will be told, in every mode", () => {
    const programItems = [{ id: "1", time: "10:00", title: "Capítulo 1: Cerimónia", location: "Sé Catedral" }, { id: "2", time: "14:00", title: "Copo de Água" }];
    const full = { ...inv, location: "Salão Nobre", showProgram: true, programItems } as unknown as Invitation;
    for (const mode of ["platform", "couple"] as const) {
      expect(publishDescription(full, mode).schedule).toEqual({
        question: "As horas e o local estão certos?",
        rows: [{ time: "10:00", title: "Cerimónia", place: "Sé Catedral" }, { time: "14:00", title: "Copo de Água", place: "Salão Nobre" }],
      });
    }
    // One place for everything is said once.
    const oneItem = { ...full, programItems: programItems.map((item) => ({ ...item, location: "Salão Nobre" })) } as unknown as Invitation;
    expect(publishDescription(oneItem, "platform").schedule?.rows).toEqual([{ time: "10:00", title: "Cerimónia", place: "" }, { time: "14:00", title: "Copo de Água", place: "" }, { time: "", title: "Salão Nobre", place: "" }]);
    expect(publishDescription({ ...full, showProgram: false }, "platform").schedule).toEqual({ question: "O local está certo?", rows: [{ time: "", title: "Salão Nobre", place: "" }] });
    expect(publishDescription({ ...full, location: "", programItems: [programItems[1]] } as unknown as Invitation, "platform").schedule?.question).toContain("Falta dizer o local");
  });
});
