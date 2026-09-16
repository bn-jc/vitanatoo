import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import JSZip from "jszip";
import { findWorksheetPath } from "./xlsxZipUtils";

function buildWorkbookBuffer(): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["a"]]), "Primeira");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["b"]]), "Segunda");
  return XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}

describe("findWorksheetPath", () => {
  it("resolves each sheet's path by name, not by append order", async () => {
    const zip = await JSZip.loadAsync(buildWorkbookBuffer());
    expect(await findWorksheetPath(zip, "Primeira")).toBe("xl/worksheets/sheet1.xml");
    expect(await findWorksheetPath(zip, "Segunda")).toBe("xl/worksheets/sheet2.xml");
  });

  it("returns null for a sheet name that doesn't exist", async () => {
    const zip = await JSZip.loadAsync(buildWorkbookBuffer());
    expect(await findWorksheetPath(zip, "Não Existe")).toBeNull();
  });

  it("returns null when workbook.xml or its rels are missing", async () => {
    const zip = new JSZip();
    zip.file("not-a-workbook.txt", "hello");
    expect(await findWorksheetPath(zip, "Sheet1")).toBeNull();
  });
});
