import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import { parseGuestRows, buildGuestExportRows, buildTableManagementRows, rowsToCsv, GUEST_EXPORT_HEADERS } from "./bulkImportParsing";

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

  describe("export -> reimport round trip (ID/Crianças/Status columns)", () => {
    it("reads ID, Crianças and Status by header name regardless of column order, ignoring the unmapped Link column", () => {
      const result = parseGuestRows([
        GUEST_EXPORT_HEADERS,
        ["g1", "Ana", "https://vitana.rsvp/sabado/ana", "841234567", "3", "1", "Mesa 1", "Confirmado", "Olá!"],
      ]);
      expect(result.errors).toEqual([]);
      expect(result.guests[0]).toMatchObject({
        id: "g1", name: "Ana", phone: "841234567", count: 3,
        childrenCount: 1, tableName: "Mesa 1", status: "CONFIRMED", message: "Olá!",
      });
    });

    it("leaves id/childrenCount/status unset for a legacy headerless row", () => {
      const result = parseGuestRows([["Ana", "", "1", "", ""]]);
      expect(result.guests[0].id).toBeUndefined();
      expect(result.guests[0].childrenCount).toBeUndefined();
      expect(result.guests[0].status).toBeUndefined();
    });

    it("errors on an unrecognized status label", () => {
      const result = parseGuestRows([GUEST_EXPORT_HEADERS, ["g1", "Ana", "", "", "1", "0", "", "Talvez", ""]]);
      expect(result.errors[0]).toContain("inválido");
    });

    it("errors when children exceed the guest count", () => {
      const result = parseGuestRows([GUEST_EXPORT_HEADERS, ["g1", "Ana", "", "", "1", "2", "", "Pendente", ""]]);
      expect(result.errors[0]).toContain("não pode exceder");
    });
  });
});

describe("buildGuestExportRows / rowsToCsv", () => {
  it("builds a header + one row per guest, resolving table names and status labels", () => {
    const rows = buildGuestExportRows(
      [{ id: "g1", name: "Ana", slug: "ana", phone: "841234567", count: 2, childrenCount: 1, tableId: "t1", status: "CONFIRMED", message: "Oi" }],
      [{ id: "t1", name: "Mesa 1" }],
      "https://vitana.rsvp/sabado"
    );
    expect(rows[0]).toEqual(GUEST_EXPORT_HEADERS);
    expect(rows[1]).toEqual(["g1", "Ana", "https://vitana.rsvp/sabado/ana", "841234567", 2, 1, "Mesa 1", "Confirmado", "Oi"]);
  });

  it("leaves the Link column blank when no baseUrl is given", () => {
    const rows = buildGuestExportRows(
      [{ id: "g1", name: "Ana", slug: "ana", phone: "", count: 1, status: "PENDING" }],
      []
    );
    expect(rows[1][2]).toBe("");
  });

  it("round-trips through CSV parsing back into the same guest data", () => {
    const rows = buildGuestExportRows(
      [{ id: "g1", name: "Ana, a noiva", slug: "ana", phone: "", count: 1, childrenCount: 0, tableId: null, status: "PENDING", message: "" }],
      [],
      "https://vitana.rsvp/sabado"
    );
    const csv = rowsToCsv(rows);
    expect(csv).toContain('"Ana, a noiva"');

    const workbook = XLSX.read(csv, { type: "string" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const parsed = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
    const result = parseGuestRows(parsed);
    expect(result.guests[0]).toMatchObject({ id: "g1", name: "Ana, a noiva", status: "PENDING" });
  });
});

describe("buildTableManagementRows", () => {
  it("summarizes an empty invitation with zero tables and guests", () => {
    const rows = buildTableManagementRows([], []);
    expect(rows).toEqual([
      ["Gestão de Mesas — Resumo"],
      [],
      ["Total de Mesas", 0],
      ["Capacidade Total", 0],
      ["Lugares Ocupados", 0],
      ["Lugares Livres", 0],
      ["Convidados Sem Mesa", 0],
      [],
      ["Mesa", "Capacidade", "Ocupados", "Livres", "Ocupação (%)", "Estado", "Convidados"],
    ]);
  });

  it("reports per-table occupancy, seated guest names (with counts), and an unassigned row", () => {
    const rows = buildTableManagementRows(
      [
        { id: "g1", name: "Ana", count: 2, tableId: "t1", status: "CONFIRMED" },
        { id: "g2", name: "Bruno", count: 1, tableId: "t1", status: "CONFIRMED" },
        { id: "g3", name: "Carla", count: 1, status: "PENDING" },
      ],
      [{ id: "t1", name: "Mesa 1", capacity: 4 }]
    );

    expect(rows.slice(2, 7)).toEqual([
      ["Total de Mesas", 1],
      ["Capacidade Total", 4],
      ["Lugares Ocupados", 3],
      ["Lugares Livres", 1],
      ["Convidados Sem Mesa", 1],
    ]);
    expect(rows).toContainEqual(["Mesa 1", 4, 3, 1, 75, "OK", "Ana (x2), Bruno"]);
    expect(rows).toContainEqual(["Sem Mesa", "", 1, "", "", "", "Carla"]);
  });

  it("flags a table seated beyond its capacity as Excedida", () => {
    const rows = buildTableManagementRows(
      [{ id: "g1", name: "Ana", count: 5, tableId: "t1", status: "CONFIRMED" }],
      [{ id: "t1", name: "Mesa 1", capacity: 4 }]
    );
    expect(rows).toContainEqual(["Mesa 1", 4, 5, -1, 125, "Excedida", "Ana (x5)"]);
  });

  it("treats a missing capacity as 0 without dividing by zero", () => {
    const rows = buildTableManagementRows([], [{ id: "t1", name: "Mesa 1" }]);
    expect(rows).toContainEqual(["Mesa 1", 0, 0, 0, 0, "OK", ""]);
  });

  it("omits the unassigned row entirely when every guest has a table", () => {
    const rows = buildTableManagementRows(
      [{ id: "g1", name: "Ana", count: 1, tableId: "t1", status: "CONFIRMED" }],
      [{ id: "t1", name: "Mesa 1", capacity: 4 }]
    );
    expect(rows.some((r) => r[0] === "Sem Mesa")).toBe(false);
  });
});
