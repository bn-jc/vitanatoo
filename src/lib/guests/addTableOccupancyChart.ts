import JSZip from "jszip";

interface AddTableOccupancyChartParams {
  /** Worksheet the chart is anchored to (must already exist in the workbook). */
  sheetName: string;
  /** 1-based row of the "Mesa | Capacidade | Ocupados | ..." header — see
   * `TABLE_MANAGEMENT_HEADER_ROW` in `bulkImportParsing.ts`. */
  headerRow: number;
  /** Number of table rows immediately below the header to plot. */
  tableCount: number;
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`${name}="([^"]*)"`));
  return m ? m[1] : null;
}

const CT_TYPES_PATH = "[Content_Types].xml";
const WORKBOOK_PATH = "xl/workbook.xml";
const WORKBOOK_RELS_PATH = "xl/_rels/workbook.xml.rels";

/**
 * Post-processes an .xlsx buffer written by SheetJS — which can only write
 * cell data, not charts — to inject a native Excel clustered-bar chart
 * ("Capacidade vs. Ocupados por Mesa") into `sheetName`, one bar pair per
 * table row. Hand-writes the OOXML drawing/chart parts Excel itself would
 * produce (chart1.xml + drawing1.xml + their relationships), the same
 * pattern used by hand-built wedding-planner templates. No-ops (returns the
 * buffer unchanged) when there are no table rows to plot, or when the target
 * sheet can't be located.
 */
export async function addTableOccupancyChart(
  xlsxBuffer: ArrayBuffer,
  { sheetName, headerRow, tableCount }: AddTableOccupancyChartParams
): Promise<ArrayBuffer> {
  if (tableCount <= 0) return xlsxBuffer;

  const zip = await JSZip.loadAsync(xlsxBuffer);

  const workbookFile = zip.file(WORKBOOK_PATH);
  const workbookRelsFile = zip.file(WORKBOOK_RELS_PATH);
  const contentTypesFile = zip.file(CT_TYPES_PATH);
  if (!workbookFile || !workbookRelsFile || !contentTypesFile) return xlsxBuffer;

  const workbookXml = await workbookFile.async("string");
  const sheetTag = (workbookXml.match(/<sheet\b[^>]*\/>/g) ?? []).find((tag) => attr(tag, "name") === sheetName);
  const rId = sheetTag && attr(sheetTag, "r:id");
  if (!rId) return xlsxBuffer;

  const workbookRelsXml = await workbookRelsFile.async("string");
  const relTag = (workbookRelsXml.match(/<Relationship\b[^>]*\/>/g) ?? []).find((tag) => attr(tag, "Id") === rId);
  const target = relTag && attr(relTag, "Target");
  if (!target) return xlsxBuffer;

  const sheetFile = target.split("/").pop() as string;
  const worksheetPath = `xl/worksheets/${sheetFile}`;
  const worksheetRelsPath = `xl/worksheets/_rels/${sheetFile}.rels`;
  const worksheetFile = zip.file(worksheetPath);
  if (!worksheetFile) return xlsxBuffer;

  const dataStart = headerRow + 1;
  const dataEnd = headerRow + tableCount;
  const escapedSheetName = sheetName.replace(/'/g, "''");
  const cell = (col: string, row: number) => `'${escapedSheetName}'!$${col}$${row}`;
  const range = (col: string) => `'${escapedSheetName}'!$${col}$${dataStart}:$${col}$${dataEnd}`;

  const series = (col: string, idx: number) => `<c:ser>
      <c:idx val="${idx}"/><c:order val="${idx}"/>
      <c:tx><c:strRef><c:f>${cell(col, headerRow)}</c:f></c:strRef></c:tx>
      <c:cat><c:strRef><c:f>${range("A")}</c:f></c:strRef></c:cat>
      <c:val><c:numRef><c:f>${range(col)}</c:f></c:numRef></c:val>
    </c:ser>`;

  const chartXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <c:chart>
    <c:title><c:tx><c:rich><a:bodyPr/><a:p><a:r><a:t>Capacidade vs. Ocupados por Mesa</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>
    <c:autoTitleDeleted val="0"/>
    <c:plotArea>
      <c:layout/>
      <c:barChart>
        <c:barDir val="col"/>
        <c:grouping val="clustered"/>
        <c:varyColors val="0"/>
        ${series("B", 0)}
        ${series("C", 1)}
        <c:gapWidth val="150"/>
        <c:axId val="111111111"/>
        <c:axId val="222222222"/>
      </c:barChart>
      <c:catAx>
        <c:axId val="111111111"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="0"/>
        <c:axPos val="b"/>
        <c:crossAx val="222222222"/>
      </c:catAx>
      <c:valAx>
        <c:axId val="222222222"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="0"/>
        <c:axPos val="l"/>
        <c:majorGridlines/>
        <c:title><c:tx><c:rich><a:bodyPr/><a:p><a:r><a:t>Lugares</a:t></a:r></a:p></c:rich></c:tx></c:title>
        <c:crossAx val="111111111"/>
      </c:valAx>
    </c:plotArea>
    <c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>
    <c:plotVisOnly val="1"/>
    <c:dispBlanksAs val="gap"/>
  </c:chart>
</c:chartSpace>`;

  const drawingXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<wsDr xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing"><oneCellAnchor><from><col>8</col><colOff>0</colOff><row>${headerRow - 1}</row><rowOff>0</rowOff></from><ext cx="5486400" cy="3200400"/><graphicFrame><nvGraphicFramePr><cNvPr id="1" name="Ocupação por Mesa"/><cNvGraphicFramePr/></nvGraphicFramePr><xfrm/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart r:id="rId1"/></a:graphicData></a:graphic></graphicFrame><clientData/></oneCellAnchor></wsDr>`;

  const drawingRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart1.xml"/></Relationships>`;

  const existingWorksheetRels = zip.file(worksheetRelsPath);
  let drawingRelId = "rId1";
  let worksheetRelsXml: string;
  if (existingWorksheetRels) {
    const content = await existingWorksheetRels.async("string");
    const usedIds = Array.from(content.matchAll(/Id="rId(\d+)"/g)).map((m) => parseInt(m[1], 10));
    drawingRelId = `rId${usedIds.length ? Math.max(...usedIds) + 1 : 1}`;
    worksheetRelsXml = content.replace(
      "</Relationships>",
      `<Relationship Id="${drawingRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`
    );
  } else {
    worksheetRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="${drawingRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`;
  }

  const worksheetXml = await worksheetFile.async("string");
  const insertBefore = worksheetXml.search(/<(tableParts|extLst)\b/);
  const drawingTag = `<drawing r:id="${drawingRelId}"/>`;
  const patchedWorksheetXml =
    insertBefore === -1
      ? worksheetXml.replace("</worksheet>", `${drawingTag}</worksheet>`)
      : worksheetXml.slice(0, insertBefore) + drawingTag + worksheetXml.slice(insertBefore);

  const contentTypesXml = await contentTypesFile.async("string");
  const extraOverrides = [
    !contentTypesXml.includes("/xl/drawings/drawing1.xml")
      ? '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>'
      : "",
    !contentTypesXml.includes("/xl/charts/chart1.xml")
      ? '<Override PartName="/xl/charts/chart1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>'
      : "",
  ].join("");
  const patchedContentTypesXml = contentTypesXml.replace("</Types>", `${extraOverrides}</Types>`);

  zip.file(worksheetPath, patchedWorksheetXml);
  zip.file(worksheetRelsPath, worksheetRelsXml);
  zip.file("xl/drawings/drawing1.xml", drawingXml);
  zip.file("xl/drawings/_rels/drawing1.xml.rels", drawingRelsXml);
  zip.file("xl/charts/chart1.xml", chartXml);
  zip.file(CT_TYPES_PATH, patchedContentTypesXml);

  return zip.generateAsync({ type: "arraybuffer" });
}
