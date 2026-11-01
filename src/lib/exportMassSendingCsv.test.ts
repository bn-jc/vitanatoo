import { describe, it, expect } from "vitest";
import { csvCell } from "./exportMassSendingCsv";

describe("csvCell", () => {
  it("quotes the value and doubles inner quotes", () => {
    expect(csvCell('Ana "Tita" Silva')).toBe('"Ana ""Tita"" Silva"');
    expect(csvCell("")).toBe('""');
  });

  it("turns a value a spreadsheet would run as a formula into plain text", () => {
    expect(csvCell('=HYPERLINK("http://evil","x")')).toBe(`"'=HYPERLINK(""http://evil"",""x"")"`);
    expect(csvCell("+SUM(A1)")).toBe(`"'+SUM(A1)"`);
    expect(csvCell("-2+3")).toBe(`"'-2+3"`);
    expect(csvCell("@cmd")).toBe(`"'@cmd"`);
    expect(csvCell("\t=1+1")).toBe(`"'\t=1+1"`);
  });

  it("leaves phone numbers and ordinary text alone", () => {
    expect(csvCell("+351 912 345 678")).toBe('"+351 912 345 678"');
    expect(csvCell("841234567")).toBe('"841234567"');
    expect(csvCell("Olá Ana = amiga")).toBe('"Olá Ana = amiga"');
  });
});
