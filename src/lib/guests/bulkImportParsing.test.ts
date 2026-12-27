import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import {
  parseGuestRows,
  buildGuestExportRows,
  buildTableManagementRows,
  buildPainelRows,
  buildInstrucoesRows,
  GUEST_EXPORT_HEADERS,
  GUEST_TEMPLATE_EXAMPLE_ROWS,
  pickGuestSheet,
} from "./bulkImportParsing";

describe("parseGuestRows", () => {
  it("returns no guests/errors for empty input", () => {
    const result = parseGuestRows([]);
    expect(result).toEqual({ guests: [], errors: [], warnings: [] });
  });

  it("skips a header row when the first cell contains 'nome'", () => {
    const result = parseGuestRows(
      [["Nome", "Telefone", "Pessoas", "Mesa", "Mensagem"], ["Ana", "841234567", "2", "Mesa 1", ""]]
    );
    expect(result.guests).toHaveLength(1);
    expect(result.guests[0].name).toBe("Ana");
  });

  it("treats the first row as data when it doesn't look like a header", () => {
    const result = parseGuestRows([["Ana", "841234567", "2", "", ""]]);
    expect(result.guests).toHaveLength(1);
  });

  it("skips a completely empty row without error", () => {
    const result = parseGuestRows([["", "", "", "", ""]]);
    expect(result).toEqual({ guests: [], errors: [], warnings: [] });
  });

  it("errors and drops the row when the name is missing", () => {
    const result = parseGuestRows([["", "841234567", "1", "", ""]]);
    expect(result.guests).toHaveLength(0);
    expect(result.errors).toEqual(["Linha 1: O nome do convidado é obrigatório."]);
  });

  it("errors on a too-short name but still includes the guest", () => {
    const result = parseGuestRows([["A", "", "1", "", ""]]);
    expect(result.guests).toHaveLength(1);
    expect(result.errors[0]).toContain("deve ter entre 2 e 100 caracteres");
  });

  it("errors on a too-long name but still includes the guest", () => {
    const longName = "A".repeat(101);
    const result = parseGuestRows([[longName, "", "1", "", ""]]);
    expect(result.guests).toHaveLength(1);
    expect(result.errors[0]).toContain("deve ter entre 2 e 100 caracteres");
  });

  it("defaults a non-numeric count to 1 without raising an error (parseInt/|| fallback quirk)", () => {
    const result = parseGuestRows([["Ana", "", "abc", "", ""]]);
    expect(result.errors).toEqual([]);
    expect(result.guests[0].count).toBe(1);
  });

  it("defaults a blank count to 1", () => {
    const result = parseGuestRows([["Ana", "", "", "", ""]]);
    expect(result.guests[0].count).toBe(1);
    expect(result.errors).toEqual([]);
  });

  it("silently treats a count of \"0\" as 1 with no error (parseInt(\"0\") || 1 quirk — 0 is falsy)", () => {
    const result = parseGuestRows([["Ana", "", "0", "", ""]]);
    expect(result.guests[0].count).toBe(1);
    expect(result.errors).toEqual([]);
  });

  it.each([["31"], ["-5"]])("errors on an out-of-range numeric count (%s) but still includes the guest", (countStr) => {
    const result = parseGuestRows([["Ana", "", countStr, "", ""]]);
    expect(result.guests).toHaveLength(1);
    expect(result.guests[0].count).toBe(Number(countStr));
    expect(result.errors[0]).toContain("é inválida (deve ser entre 1 e 30)");
  });

  it("accepts a valid in-range count with no error", () => {
    const result = parseGuestRows([["Ana", "", "5", "", ""]]);
    expect(result.errors).toEqual([]);
    expect(result.guests[0].count).toBe(5);
  });

  it("allows an empty phone (optional field)", () => {
    const result = parseGuestRows([["Ana", "", "1", "", ""]]);
    expect(result.errors).toEqual([]);
  });

  it("errors on an invalid phone but still includes the guest", () => {
    const result = parseGuestRows([["Ana", "12345", "1", "", ""]]);
    expect(result.guests).toHaveLength(1);
    expect(result.guests[0].phone).toBe("12345");
    expect(result.errors[0]).toContain("Telemóvel inválido");
  });

  it("accepts a valid Mozambican phone with no error", () => {
    const result = parseGuestRows([["Ana", "841234567", "1", "", ""]]);
    expect(result.errors).toEqual([]);
  });

  it("carries the table name and message through untouched", () => {
    const result = parseGuestRows([["Ana", "", "1", "Mesa 3", "Bem-vinda!"]]);
    expect(result.guests[0].tableName).toBe("Mesa 3");
    expect(result.guests[0].message).toBe("Bem-vinda!");
  });

  it("does not deduplicate repeated phone numbers across rows", () => {
    const result = parseGuestRows(
      [["Ana", "841234567", "1", "", ""], ["Bruno", "841234567", "1", "", ""]]
    );
    expect(result.guests).toHaveLength(2);
    expect(result.errors).toEqual([]);
  });

  describe("export -> reimport round trip (ID/Status columns)", () => {
    it("reads ID and Status by header name regardless of column order, ignoring the unmapped Link column", () => {
      const result = parseGuestRows([
        GUEST_EXPORT_HEADERS,
        ["g1", "Ana", "841234567", "3", "Mesa 1", "https://vitana.rsvp/sabado/ana", "Confirmado", "Olá!"],
      ]);
      expect(result.errors).toEqual([]);
      expect(result.guests[0]).toMatchObject({
        id: "g1", name: "Ana", phone: "841234567", count: 3,
        tableName: "Mesa 1", status: "CONFIRMED", message: "Olá!",
      });
    });

    it("still imports an older file with a 'Crianças' column, ignoring it", () => {
      const result = parseGuestRows([
        ["ID", "Nome", "Telefone", "Pessoas", "Crianças", "Mesa", "Link", "Status", "Mensagem"],
        ["g1", "Ana", "", "3", "1", "Mesa 1", "", "Confirmado", ""],
      ]);
      expect(result.errors).toEqual([]);
      expect(result.guests[0]).toMatchObject({ id: "g1", count: 3, tableName: "Mesa 1", status: "CONFIRMED" });
      expect(result.guests[0]).not.toHaveProperty("childrenCount");
    });

    it("leaves id/status unset for a legacy headerless row", () => {
      const result = parseGuestRows([["Ana", "", "1", "", ""]]);
      expect(result.guests[0].id).toBeUndefined();
      expect(result.guests[0].status).toBeUndefined();
    });

    it("errors on an unrecognized status label", () => {
      const result = parseGuestRows([GUEST_EXPORT_HEADERS, ["g1", "Ana", "", "1", "", "", "Talvez", ""]]);
      expect(result.errors[0]).toContain("inválido");
    });
  });
});

describe("Grupo column", () => {
  it("reads the group name, tidying its spaces", () => {
    const { guests, errors } = parseGuestRows([["Nome", "Grupo"], ["Ana", "  Amigos   da  Noiva "]]);
    expect(errors).toEqual([]);
    expect(guests[0].groupName).toBe("Amigos da Noiva");
  });

  it("gives a blank Grupo cell as an empty name (no group)", () => {
    const { guests } = parseGuestRows([["Nome", "Grupo"], ["Ana", ""]]);
    expect(guests[0].groupName).toBe("");
  });

  it("leaves groupName unset when the file has no Grupo column, so groups stay as they are", () => {
    expect(parseGuestRows([["Nome", "Mesa"], ["Ana", "Mesa 1"]]).guests[0]).not.toHaveProperty("groupName");
    expect(parseGuestRows([["Ana", "841234567"]]).guests[0]).not.toHaveProperty("groupName");
  });
});

describe("buildGuestExportRows", () => {
  it("builds a header + one row per guest, resolving table names and status labels", () => {
    const rows = buildGuestExportRows(
      [{ id: "g1", name: "Ana", slug: "ana", phone: "841234567", count: 2, tableId: "t1", status: "CONFIRMED", message: "Oi" }],
      [{ id: "t1", name: "Mesa 1" }],
      "https://vitana.rsvp/sabado"
    );
    expect(rows[0]).toEqual(GUEST_EXPORT_HEADERS);
    expect(rows[1]).toEqual(["g1", "Ana", "841234567", 2, "Mesa 1", "https://vitana.rsvp/sabado/ana", "Confirmado", "Oi", "", "", "", ""]);
  });

  it("round-trips the second number, and leaves it out of a file without the column", () => {
    const rows = buildGuestExportRows([{ id: "g1", name: "Ana", phone: "841234567", secondPhone: "861234567", count: 2, status: "PENDING" }], []);
    expect(parseGuestRows(rows).guests[0]).toMatchObject({ phone: "841234567", secondPhone: "861234567" });
    expect(parseGuestRows([["Nome", "Telefone"], ["Ana", "841234567"]]).guests[0]).not.toHaveProperty("secondPhone");
    expect(parseGuestRows([["Nome", "Telefone 2"], ["Ana", "123"]]).errors).toHaveLength(1);
  });

  it("writes the guest's group name, or blank for no group or a group that's gone", () => {
    const rows = buildGuestExportRows(
      [
        { id: "g1", name: "Ana", count: 1, status: "PENDING", groupId: "grp1" },
        { id: "g2", name: "Rui", count: 1, status: "PENDING", groupId: null },
        { id: "g3", name: "Eva", count: 1, status: "PENDING", groupId: "deleted" },
      ],
      [],
      "",
      [{ id: "grp1", name: "Amigos" }]
    );
    expect(rows.slice(1).map((r) => r[10])).toEqual(["Amigos", "", ""]);
  });

  it("round-trips the group through an exported workbook", () => {
    const rows = buildGuestExportRows(
      [{ id: "g1", name: "Ana", count: 1, status: "PENDING", groupId: "grp1" }],
      [],
      "",
      [{ id: "grp1", name: "Amigos" }]
    );
    const parsed = XLSX.utils.sheet_to_json<unknown[]>(XLSX.utils.aoa_to_sheet(rows), { header: 1 });
    expect(parseGuestRows(parsed).guests[0]).toMatchObject({ id: "g1", groupName: "Amigos" });
  });

  it("leaves the Link column blank when no baseUrl is given", () => {
    const rows = buildGuestExportRows(
      [{ id: "g1", name: "Ana", slug: "ana", phone: "", count: 1, status: "PENDING" }],
      []
    );
    expect(rows[1][5]).toBe("");
  });

  it("round-trips through an exported workbook back into the same guest data", () => {
    const rows = buildGuestExportRows(
      [{ id: "g1", name: "Ana, a noiva", slug: "ana", phone: "", count: 1, tableId: null, status: "PENDING", message: "" }],
      [],
      "https://vitana.rsvp/sabado"
    );
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    const parsed = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
    const result = parseGuestRows(parsed);
    expect(result.guests[0]).toMatchObject({ id: "g1", name: "Ana, a noiva", status: "PENDING" });
  });
});

describe("buildTableManagementRows", () => {
  it("summarizes zero tables with formulas over an empty (but valid) row-10 range", () => {
    const rows = buildTableManagementRows([]);
    expect(rows).toEqual([
      ["Gestão de Mesas — Resumo"],
      [],
      ["Total de Mesas", { f: "COUNTA($A$10:$A$10)" }],
      ["Capacidade Total", { f: "SUM($B$10:$B$10)" }],
      ["Lugares Ocupados", { f: "SUM($C$10:$C$10)" }],
      ["Lugares Livres", { f: "SUM($D$10:$D$10)" }],
      [
        "Convidados Sem Mesa",
        { f: 'SUMIFS(Convidados!$D$2:$D$501,Convidados!$E$2:$E$501,"",Convidados!$B$2:$B$501,"<>",Convidados!$G$2:$G$501,"<>Recusado",Convidados!$I$2:$I$501,"")+SUMIFS(Convidados!$I$2:$I$501,Convidados!$E$2:$E$501,"",Convidados!$B$2:$B$501,"<>",Convidados!$G$2:$G$501,"<>Recusado")' },
      ],
      [],
      ["Mesa", "Capacidade", "Ocupados", "Livres", "Ocupação (%)", "Estado"],
    ]);
  });

  it("emits a static Mesa/Capacidade pair and formula cells for every guest-derived column", () => {
    const rows = buildTableManagementRows([
      { id: "t1", name: "Mesa 1", capacity: 4 },
      { id: "t2", name: "Mesa 2", capacity: 6 },
    ]);

    expect(rows.slice(2, 7)).toEqual([
      ["Total de Mesas", { f: "COUNTA($A$10:$A$11)" }],
      ["Capacidade Total", { f: "SUM($B$10:$B$11)" }],
      ["Lugares Ocupados", { f: "SUM($C$10:$C$11)" }],
      ["Lugares Livres", { f: "SUM($D$10:$D$11)" }],
      [
        "Convidados Sem Mesa",
        { f: 'SUMIFS(Convidados!$D$2:$D$501,Convidados!$E$2:$E$501,"",Convidados!$B$2:$B$501,"<>",Convidados!$G$2:$G$501,"<>Recusado",Convidados!$I$2:$I$501,"")+SUMIFS(Convidados!$I$2:$I$501,Convidados!$E$2:$E$501,"",Convidados!$B$2:$B$501,"<>",Convidados!$G$2:$G$501,"<>Recusado")' },
      ],
    ]);

    // Row 10 = Mesa 1 (first table row after the fixed 9-row header block).
    expect(rows[9]).toEqual([
      "Mesa 1",
      4,
      { f: 'IF($A10="","",SUMIFS(Convidados!$D$2:$D$501,Convidados!$E$2:$E$501,$A10,Convidados!$G$2:$G$501,"<>Recusado",Convidados!$I$2:$I$501,"")+SUMIFS(Convidados!$I$2:$I$501,Convidados!$E$2:$E$501,$A10,Convidados!$G$2:$G$501,"<>Recusado"))' },
      { f: 'IF($A10="","",$B10-$C10)' },
      { f: 'IF(OR($A10="",N($B10)=0),"",ROUND($C10/$B10*100,0))' },
      {
        f:
          'IF($A10="","",IF(N($B10)=0,"Sem capacidade",IF($C10>$B10,"Excedida",' +
          'IF($C10=0,"Vazia",IF($C10=$B10,"Cheia",IF($C10/$B10<0.6,"Pouco ocupada","Equilibrada"))))))',
      },
    ]);
    // Row 11 = Mesa 2, same formula shape shifted down one row.
    expect(rows[10][0]).toBe("Mesa 2");
    expect(rows[10][2]).toEqual({ f: 'IF($A11="","",SUMIFS(Convidados!$D$2:$D$501,Convidados!$E$2:$E$501,$A11,Convidados!$G$2:$G$501,"<>Recusado",Convidados!$I$2:$I$501,"")+SUMIFS(Convidados!$I$2:$I$501,Convidados!$E$2:$E$501,$A11,Convidados!$G$2:$G$501,"<>Recusado"))' });
  });

  it("treats a missing capacity as 0", () => {
    const rows = buildTableManagementRows([{ id: "t1", name: "Mesa 1" }]);
    expect(rows[9][1]).toBe(0);
  });
});

describe("buildPainelRows", () => {
  it("builds a fixed formula template with no arguments", () => {
    const rows = buildPainelRows();
    expect(rows[0]).toEqual(["Painel — Visão Geral"]);
    expect(rows).toContainEqual(["Convites", { f: 'COUNTIF(Convidados!$B$2:$B$501,"<>")' }]);
    expect(rows).toContainEqual(["Confirmados", { f: 'COUNTIF(Convidados!$G$2:$G$501,"Confirmado")' }]);
    expect(rows).toContainEqual(["Pendentes", { f: 'COUNTIF(Convidados!$G$2:$G$501,"Pendente")' }]);
    expect(rows).toContainEqual(["Recusados", { f: 'COUNTIF(Convidados!$G$2:$G$501,"Recusado")' }]);
    expect(rows).toContainEqual(["Taxa de resposta (%)", { f: "IFERROR(ROUND((B5+B7)/B4*100,0),0)" }]);
    expect(rows).toContainEqual(["Pessoas convidadas", { f: "SUM(Convidados!$D$2:$D$501)" }]);
    expect(rows).toContainEqual(["Pessoas confirmadas", { f: 'SUMIFS(Convidados!$D$2:$D$501,Convidados!$G$2:$G$501,"Confirmado",Convidados!$I$2:$I$501,"")+SUMIFS(Convidados!$I$2:$I$501,Convidados!$G$2:$G$501,"Confirmado")' }]);
    expect(rows).toContainEqual(["Média de pessoas por convite", { f: "IFERROR(B11/B4,0)" }]);
    expect(rows).toContainEqual(["Convidados sem mesa", { f: "'Gestão de Mesas'!$B$7" }]);
  });

  it("has the response-rate and average-party-size formulas pointing at the rows their inputs actually sit on", () => {
    const rows = buildPainelRows();
    // 1-based row numbers: Convites=4, Confirmados=5, Recusados=7, Pessoas convidadas=11, Média=13.
    expect(rows[3][0]).toBe("Convites");
    expect(rows[4][0]).toBe("Confirmados");
    expect(rows[6][0]).toBe("Recusados");
    expect(rows[7]).toEqual(["Taxa de resposta (%)", { f: "IFERROR(ROUND((B5+B7)/B4*100,0),0)" }]);
    expect(rows[10][0]).toBe("Pessoas convidadas");
    expect(rows[12]).toEqual(["Média de pessoas por convite", { f: "IFERROR(B11/B4,0)" }]);
  });
});

describe("buildInstrucoesRows", () => {
  it("is static text mentioning all four sheet names", () => {
    const rows = buildInstrucoesRows();
    const flat = rows.flat().join(" ");
    expect(flat).toContain("Instruções");
    expect(flat).toContain("Painel");
    expect(flat).toContain("Convidados");
    expect(flat).toContain("Gestão de Mesas");
    expect(rows.every((r) => r.every((c) => typeof c === "string"))).toBe(true);
  });
});

describe("GUEST_TEMPLATE_EXAMPLE_ROWS", () => {
  it("matches the GUEST_EXPORT_HEADERS column count and leaves ID blank (so reimport creates new guests)", () => {
    for (const row of GUEST_TEMPLATE_EXAMPLE_ROWS) {
      expect(row).toHaveLength(GUEST_EXPORT_HEADERS.length);
      expect(row[0]).toBe("");
    }
  });
});

describe("Vêm and Acompanhantes columns", () => {
  const header = ["ID", "Nome", "Pessoas", "Vêm", "Acompanhantes"];

  it("exports how many are coming only when fewer, and the names comma-separated", () => {
    const rows = buildGuestExportRows([
      { id: "g1", name: "Ana", count: 4, attendingCount: 3, status: "CONFIRMED", companionNames: JSON.stringify(["Rui", "Sara"]) },
      { id: "g2", name: "Bia", count: 2, status: "PENDING" },
    ], []);
    expect(rows[1].slice(8, 10)).toEqual([3, "Rui, Sara"]);
    expect(rows[2].slice(8, 10)).toEqual(["", ""]);
  });

  it("reads them back: a number, blank for everyone and no names", () => {
    const result = parseGuestRows([header, ["g1", "Ana", 4, 3, "Rui, Sara"], ["g2", "Bia", 2, "", ""], ["g3", "Tó", 3, 3, ""]]);
    expect(result.errors).toEqual([]);
    expect(result.guests[0]).toMatchObject({ attendingCount: 3, companionNames: ["Rui", "Sara"] });
    expect(result.guests[1]).toMatchObject({ attendingCount: null, companionNames: [] });
    // Everyone invited is stored as "everyone".
    expect(result.guests[2]).toMatchObject({ attendingCount: null });
  });

  it("leaves both out for a file without those columns, so an older export changes neither", () => {
    const result = parseGuestRows([["ID", "Nome", "Pessoas"], ["g1", "Ana", 4]]);
    expect(result.guests[0]).not.toHaveProperty("attendingCount");
    expect(result.guests[0]).not.toHaveProperty("companionNames");
  });

  it("flags more coming than invited, and more names than people coming", () => {
    const result = parseGuestRows([header, ["", "Ana", 2, 3, ""], ["", "Bia", 3, 2, "Rui, Sara"]]);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0]).toMatch(/"Vêm" deve ser de 1 a 2/);
    expect(result.errors[1]).toMatch(/2 acompanhantes para 1 lugar/);
  });

  it("round-trips through an exported workbook", () => {
    const rows = buildGuestExportRows([{ id: "g1", name: "Ana", count: 4, attendingCount: 2, status: "CONFIRMED", companionNames: JSON.stringify(["Rui"]) }], []);
    const parsed = XLSX.utils.sheet_to_json<unknown[]>(XLSX.utils.aoa_to_sheet(rows), { header: 1 });
    expect(parseGuestRows(parsed).guests[0]).toMatchObject({ count: 4, attendingCount: 2, companionNames: ["Rui"] });
  });
});

describe("pickGuestSheet", () => {
  it("reads Convidados without a warning, wherever it is", () => {
    expect(pickGuestSheet(["Instruções", "Painel", "Convidados", "Gestão de Mesas"])).toEqual({ sheetName: "Convidados" });
  });

  it("reads a one-sheet file without a warning", () => {
    expect(pickGuestSheet(["Sheet1"])).toEqual({ sheetName: "Sheet1" });
  });

  it("skips the export's own sheets and warns when Convidados was renamed", () => {
    const { sheetName, warning } = pickGuestSheet(["Instruções", "Painel", "Lista", "Gestão de Mesas"]);
    expect(sheetName).toBe("Lista");
    expect(warning).toContain('"Convidados"');
    expect(warning).toContain('"Lista"');
  });

  it("warns and reads the first sheet of another multi-sheet workbook", () => {
    const { sheetName, warning } = pickGuestSheet(["Folha1", "Folha2"]);
    expect(sheetName).toBe("Folha1");
    expect(warning).toContain('"Folha1"');
  });

  it("falls back to the first sheet when only the export's own sheets are left", () => {
    expect(pickGuestSheet(["Instruções", "Painel"]).sheetName).toBe("Instruções");
  });
});
