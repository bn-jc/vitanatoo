import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import JSZip from "jszip";
import { applyWorkbookFormatting } from "./applyWorkbookFormatting";

function buildSampleWorkbook(): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet([["Title"], [], ["Section"], ["Label", "Value"], [], ["H1", "H2", "H3"], ["a", "b", "c"], ["d", "e", "f"]]),
    "Sheet1"
  );
  return XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}

async function readStylesXml(buffer: ArrayBuffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  return zip.file("xl/styles.xml")!.async("string");
}

async function readSheet1Xml(buffer: ArrayBuffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  return zip.file("xl/worksheets/sheet1.xml")!.async("string");
}

describe("applyWorkbookFormatting", () => {
  it("appends 3 fonts, 2 fills, 1 border, and 4 cellXfs to styles.xml, bumping each count", async () => {
    const buffer = buildSampleWorkbook();
    const before = await readStylesXml(buffer);
    const beforeCounts = {
      fonts: Number(before.match(/<fonts count="(\d+)">/)![1]),
      fills: Number(before.match(/<fills count="(\d+)">/)![1]),
      borders: Number(before.match(/<borders count="(\d+)">/)![1]),
      cellXfs: Number(before.match(/<cellXfs count="(\d+)">/)![1]),
    };

    const out = await applyWorkbookFormatting(buffer, [{ sheetName: "Sheet1", columnWidths: [10, 10, 10] }]);
    const after = await readStylesXml(out);

    expect(Number(after.match(/<fonts count="(\d+)">/)![1])).toBe(beforeCounts.fonts + 3);
    expect(Number(after.match(/<fills count="(\d+)">/)![1])).toBe(beforeCounts.fills + 2);
    expect(Number(after.match(/<borders count="(\d+)">/)![1])).toBe(beforeCounts.borders + 1);
    expect(Number(after.match(/<cellXfs count="(\d+)">/)![1])).toBe(beforeCounts.cellXfs + 4);
  });

  it("styles the title row, section header rows, table header, and data grid with distinct style indices", async () => {
    const buffer = buildSampleWorkbook();
    const out = await applyWorkbookFormatting(buffer, [
      {
        sheetName: "Sheet1",
        columnWidths: [15, 12, 12],
        titleRow: 1,
        sectionHeaderRows: [3],
        tableHeader: { row: 6, cols: 3 },
        dataGrid: { startRow: 7, endRow: 8, cols: 3 },
      },
    ]);
    const xml = await readSheet1Xml(out);

    const styleOf = (ref: string) => {
      const m = xml.match(new RegExp(`<c r="${ref}" s="(\\d+)"`));
      return m ? Number(m[1]) : null;
    };

    const title = styleOf("A1");
    const section = styleOf("A3");
    const header = styleOf("A6");
    const headerC = styleOf("C6");
    const data = styleOf("A7");
    const dataF = styleOf("C8");

    expect(title).not.toBeNull();
    expect(section).not.toBeNull();
    expect(header).not.toBeNull();
    expect(data).not.toBeNull();
    // All four roles get distinct style indices, and every header/data cell
    // in the same role shares its index.
    expect(new Set([title, section, header, data]).size).toBe(4);
    expect(headerC).toBe(header);
    expect(dataF).toBe(data);
    // Untouched cells (e.g. the "Value" label at B4) keep no `s=` at all.
    expect(xml).not.toMatch(/<c r="B4" s=/);
  });

  it("inserts a <cols> element with one <col> per width, before <sheetData>", async () => {
    const buffer = buildSampleWorkbook();
    const out = await applyWorkbookFormatting(buffer, [{ sheetName: "Sheet1", columnWidths: [8, 30, 14] }]);
    const xml = await readSheet1Xml(out);

    expect(xml).toContain(
      '<cols><col min="1" max="1" width="8" customWidth="1"/><col min="2" max="2" width="30" customWidth="1"/><col min="3" max="3" width="14" customWidth="1"/></cols><sheetData>'
    );
  });

  it("freezes the given number of top rows via a <pane> in <sheetView>", async () => {
    const buffer = buildSampleWorkbook();
    const out = await applyWorkbookFormatting(buffer, [{ sheetName: "Sheet1", columnWidths: [], freezeRows: 1 }]);
    const xml = await readSheet1Xml(out);

    expect(xml).toContain('<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>');
    expect(xml).toContain('<selection pane="bottomLeft"/>');
  });

  it("skips a sheet spec whose sheet name doesn't exist, without touching the workbook", async () => {
    const buffer = buildSampleWorkbook();
    const out = await applyWorkbookFormatting(buffer, [{ sheetName: "Não Existe", columnWidths: [10] }]);
    const workbook = XLSX.read(out, { type: "array" });
    expect(workbook.SheetNames).toEqual(["Sheet1"]);
  });

  it("still produces a workbook the xlsx reader can open, with the original cell data intact", async () => {
    const buffer = buildSampleWorkbook();
    const out = await applyWorkbookFormatting(buffer, [
      { sheetName: "Sheet1", columnWidths: [10, 10, 10], titleRow: 1, tableHeader: { row: 6, cols: 3 }, dataGrid: { startRow: 7, endRow: 8, cols: 3 } },
    ]);
    const workbook = XLSX.read(out, { type: "array" });
    const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets["Sheet1"], { header: 1 });
    expect(rows[0]).toEqual(["Title"]);
    expect(rows[6]).toEqual(["a", "b", "c"]);
  });
});
