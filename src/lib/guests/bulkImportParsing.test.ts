import { describe, it, expect } from "vitest";
import { parseGuestRows } from "./bulkImportParsing";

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
});
