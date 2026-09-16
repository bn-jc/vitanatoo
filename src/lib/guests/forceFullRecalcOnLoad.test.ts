import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import JSZip from "jszip";
import { forceFullRecalcOnLoad } from "./forceFullRecalcOnLoad";

function buildWorkbookBuffer(): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["A"], [{ f: "1+1" }]]), "Sheet1");
  return XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}

describe("forceFullRecalcOnLoad", () => {
  it("adds a fullCalcOnLoad calcPr to workbook.xml", async () => {
    const buffer = buildWorkbookBuffer();
    const out = await forceFullRecalcOnLoad(buffer);
    const zip = await JSZip.loadAsync(out);
    const workbookXml = await zip.file("xl/workbook.xml")!.async("string");
    expect(workbookXml).toContain('<calcPr calcId="0" fullCalcOnLoad="1"/>');
  });

  it("is idempotent — running it twice doesn't duplicate the calcPr element", async () => {
    const buffer = buildWorkbookBuffer();
    const once = await forceFullRecalcOnLoad(buffer);
    const twice = await forceFullRecalcOnLoad(once);
    const zip = await JSZip.loadAsync(twice);
    const workbookXml = await zip.file("xl/workbook.xml")!.async("string");
    expect(workbookXml.match(/<calcPr/g)).toHaveLength(1);
  });

  it("leaves the rest of the workbook untouched", async () => {
    const buffer = buildWorkbookBuffer();
    const out = await forceFullRecalcOnLoad(buffer);
    const workbook = XLSX.read(out, { type: "array" });
    expect(workbook.SheetNames).toEqual(["Sheet1"]);
  });

  it("no-ops when xl/workbook.xml is missing", async () => {
    const zip = new JSZip();
    zip.file("not-a-workbook.txt", "hello");
    const buffer = await zip.generateAsync({ type: "arraybuffer" });
    const out = await forceFullRecalcOnLoad(buffer);
    expect(out).toBe(buffer);
  });
});
