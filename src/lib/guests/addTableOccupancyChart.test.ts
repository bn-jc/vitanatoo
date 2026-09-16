import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import JSZip from "jszip";
import { addTableOccupancyChart } from "./addTableOccupancyChart";

/** Builds a two-sheet .xlsx buffer shaped like the real "Gestão de Mesas"
 * report sheet — a fixed 5-line summary block, a header row, then one row
 * per table — for exercising the chart-injection step in isolation. */
function buildSampleWorkbook(tableRows: (string | number)[][]) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["Nome"], ["Ana"]]), "Convidados");
  const reportRows: (string | number)[][] = [
    ["Gestão de Mesas — Resumo"],
    [],
    ["Total de Mesas", tableRows.length],
    ["Capacidade Total", 0],
    ["Lugares Ocupados", 0],
    ["Lugares Livres", 0],
    ["Convidados Sem Mesa", 0],
    [],
    ["Mesa", "Capacidade", "Ocupados", "Livres", "Ocupação (%)", "Estado", "Convidados"],
    ...tableRows,
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(reportRows), "Gestão de Mesas");
  return XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}

describe("addTableOccupancyChart", () => {
  it("no-ops and returns the same buffer when there are no tables to plot", async () => {
    const buffer = buildSampleWorkbook([]);
    const result = await addTableOccupancyChart(buffer, { sheetName: "Gestão de Mesas", headerRow: 9, tableCount: 0 });
    expect(result).toBe(buffer);
  });

  it("no-ops when the named sheet doesn't exist in the workbook", async () => {
    const buffer = buildSampleWorkbook([["Mesa 1", 4, 3, 1, 75, "OK", "Ana (x2)"]]);
    const result = await addTableOccupancyChart(buffer, { sheetName: "Não Existe", headerRow: 9, tableCount: 1 });
    expect(result).toBe(buffer);
  });

  it("injects a chart part referencing the correct category/value ranges for the table rows", async () => {
    const buffer = buildSampleWorkbook([
      ["Mesa 1", 4, 3, 1, 75, "OK", "Ana (x2), Bruno"],
      ["Mesa 2", 6, 4, 2, 67, "OK", "Carla (x4)"],
    ]);

    const out = await addTableOccupancyChart(buffer, { sheetName: "Gestão de Mesas", headerRow: 9, tableCount: 2 });
    const zip = await JSZip.loadAsync(out);

    const chartXml = await zip.file("xl/charts/chart1.xml")!.async("string");
    expect(chartXml).toContain("Capacidade vs. Ocupados por Mesa");
    // Series names come from the header row (row 9); categories/values span
    // the two table rows that follow it (rows 10-11).
    expect(chartXml).toContain("'Gestão de Mesas'!$B$9");
    expect(chartXml).toContain("'Gestão de Mesas'!$C$9");
    expect(chartXml).toContain("'Gestão de Mesas'!$A$10:$A$11");
    expect(chartXml).toContain("'Gestão de Mesas'!$B$10:$B$11");
    expect(chartXml).toContain("'Gestão de Mesas'!$C$10:$C$11");

    const drawingXml = await zip.file("xl/drawings/drawing1.xml")!.async("string");
    expect(drawingXml).toContain('<c:chart r:id="rId1"/>');

    const drawingRels = await zip.file("xl/drawings/_rels/drawing1.xml.rels")!.async("string");
    expect(drawingRels).toContain("../charts/chart1.xml");
  });

  it("wires the worksheet to the drawing via a <drawing> element and a matching rels file", async () => {
    const buffer = buildSampleWorkbook([["Mesa 1", 4, 3, 1, 75, "OK", "Ana (x2)"]]);
    const out = await addTableOccupancyChart(buffer, { sheetName: "Gestão de Mesas", headerRow: 9, tableCount: 1 });
    const zip = await JSZip.loadAsync(out);

    const sheet2Xml = await zip.file("xl/worksheets/sheet2.xml")!.async("string");
    expect(sheet2Xml).toMatch(/<drawing r:id="rId1"\/>\s*<\/worksheet>/);

    const sheetRels = await zip.file("xl/worksheets/_rels/sheet2.xml.rels")!.async("string");
    expect(sheetRels).toContain("../drawings/drawing1.xml");

    // The other sheet (Convidados) is untouched — no drawing relationship.
    expect(zip.file("xl/worksheets/_rels/sheet1.xml.rels")).toBeNull();
  });

  it("declares the new parts' content types", async () => {
    const buffer = buildSampleWorkbook([["Mesa 1", 4, 3, 1, 75, "OK", ""]]);
    const out = await addTableOccupancyChart(buffer, { sheetName: "Gestão de Mesas", headerRow: 9, tableCount: 1 });
    const zip = await JSZip.loadAsync(out);

    const contentTypesXml = await zip.file("[Content_Types].xml")!.async("string");
    expect(contentTypesXml).toContain('PartName="/xl/drawings/drawing1.xml"');
    expect(contentTypesXml).toContain('PartName="/xl/charts/chart1.xml"');
  });

  it("still produces a workbook the xlsx reader can open, with the original cell data intact", async () => {
    const buffer = buildSampleWorkbook([["Mesa 1", 4, 3, 1, 75, "OK", "Ana (x2)"]]);
    const out = await addTableOccupancyChart(buffer, { sheetName: "Gestão de Mesas", headerRow: 9, tableCount: 1 });

    const workbook = XLSX.read(out, { type: "array" });
    expect(workbook.SheetNames).toEqual(["Convidados", "Gestão de Mesas"]);
    const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets["Gestão de Mesas"], { header: 1 });
    expect(rows[8]).toEqual(["Mesa", "Capacidade", "Ocupados", "Livres", "Ocupação (%)", "Estado", "Convidados"]);
    expect(rows[9]).toEqual(["Mesa 1", 4, 3, 1, 75, "OK", "Ana (x2)"]);
  });
});
