import JSZip from "jszip";
import { findWorksheetPath } from "./xlsxZipUtils";

/** A single-tab-styled row: just the label cell (column A) gets the style —
 * used for sheet titles and the "Respostas (RSVP)"-style section headers in
 * Painel/Instruções. */
export interface SheetFormattingSpec {
  sheetName: string;
  /** Column width in Excel "characters" units, one entry per column starting at A. */
  columnWidths: number[];
  /** Freezes this many top rows (e.g. 1 to keep a column-header row visible
   * while scrolling a long Convidados list). */
  freezeRows?: number;
  /** 1-based row styled as the sheet's big bold title. */
  titleRow?: number;
  /** 1-based rows (column A only) styled as bold section headers. */
  sectionHeaderRows?: number[];
  /** The "ID | Nome | ..." / "Mesa | Capacidade | ..." column-header row —
   * gets the bold-white-on-fill + border treatment across `cols` columns. */
  tableHeader?: { row: number; cols: number };
  /** Data rows below `tableHeader` that get a thin border grid. */
  dataGrid?: { startRow: number; endRow: number; cols: number };
}

/** Appends `entriesXml` to a `<TAG count="N">...</TAG>` section in styles.xml
 * and bumps its count, returning the 0-based index the first new entry landed at. */
function appendToCountedSection(
  xml: string,
  tag: string,
  entriesXml: string,
  entriesAdded: number
): { xml: string; startIndex: number } {
  const openTagMatch = xml.match(new RegExp(`<${tag} count="(\\d+)">`));
  if (!openTagMatch) return { xml, startIndex: 0 };
  const startIndex = parseInt(openTagMatch[1], 10);
  const withNewCount = xml.replace(openTagMatch[0], `<${tag} count="${startIndex + entriesAdded}">`);
  const withNewEntries = withNewCount.replace(new RegExp(`</${tag}>`), `${entriesXml}</${tag}>`);
  return { xml: withNewEntries, startIndex };
}

/** 1-based column number -> spreadsheet letter ("A", "B", ..., "Z", "AA", ...). */
function columnLetter(n: number): string {
  let s = "";
  let i = n;
  while (i > 0) {
    const rem = (i - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    i = Math.floor((i - 1) / 26);
  }
  return s;
}

/** Sets `s="styleIndex"` on an existing `<c r="ref" .../>` cell. No-ops if
 * the cell was never written (e.g. a row shorter than `cols`). */
function styleCell(xml: string, ref: string, styleIndex: number): string {
  const needle = `<c r="${ref}"`;
  return xml.includes(needle) ? xml.replace(needle, `<c r="${ref}" s="${styleIndex}"`) : xml;
}

const HEADER_FILL_RGB = "FFC2185B"; // deep rose
const SECTION_FILL_RGB = "FFFCE4EC"; // light blush
const BORDER_RGB = "FFBDBDBD"; // light gray grid lines

function solidFillXml(rgb: string): string {
  return `<fill><patternFill patternType="solid"><fgColor rgb="${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;
}

/**
 * Post-processes an .xlsx buffer written by SheetJS — whose free/community
 * build silently drops any cell `.s` style you set, styling being a Pro-only
 * write feature there — to add real header/title/border formatting by hand:
 * a small palette of fonts/fills/borders/cellXfs appended to `xl/styles.xml`,
 * referenced from the target cells via their `s=` attribute, plus column
 * widths and frozen header rows. No-ops per-sheet if that sheet or
 * `xl/styles.xml` can't be found.
 */
export async function applyWorkbookFormatting(xlsxBuffer: ArrayBuffer, sheets: SheetFormattingSpec[]): Promise<ArrayBuffer> {
  const zip = await JSZip.loadAsync(xlsxBuffer);

  const stylesFile = zip.file("xl/styles.xml");
  if (!stylesFile) return xlsxBuffer;
  let stylesXml = await stylesFile.async("string");

  const fontsXml =
    '<font><b/><sz val="14"/><color rgb="FF000000"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FF000000"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font>';
  const { xml: withFonts, startIndex: fontStart } = appendToCountedSection(stylesXml, "fonts", fontsXml, 3);
  const [fontTitle, fontSection, fontHeader] = [fontStart, fontStart + 1, fontStart + 2];

  // Not two `${CONSTANT}` template literals joined with `+`: the production
  // minifier folded those into one string and dropped the first fill's
  // `"/><bgColor indexed="64"/></patternFill></fill>`, leaving styles.xml
  // malformed (Excel then offers to "recover" the file).
  const fillsXml = [SECTION_FILL_RGB, HEADER_FILL_RGB].map(solidFillXml).join("");
  const { xml: withFills, startIndex: fillStart } = appendToCountedSection(withFonts, "fills", fillsXml, 2);
  const [fillSection, fillHeader] = [fillStart, fillStart + 1];

  const bordersXml =
    `<border><left style="thin"><color rgb="${BORDER_RGB}"/></left><right style="thin"><color rgb="${BORDER_RGB}"/></right>` +
    `<top style="thin"><color rgb="${BORDER_RGB}"/></top><bottom style="thin"><color rgb="${BORDER_RGB}"/></bottom><diagonal/></border>`;
  const { xml: withBorders, startIndex: borderStart } = appendToCountedSection(withFills, "borders", bordersXml, 1);
  const borderThin = borderStart;

  const cellXfsXml =
    `<xf numFmtId="0" fontId="${fontTitle}" fillId="0" borderId="0" xfId="0" applyFont="1"/>` +
    `<xf numFmtId="0" fontId="${fontSection}" fillId="${fillSection}" borderId="0" xfId="0" applyFont="1" applyFill="1"/>` +
    `<xf numFmtId="0" fontId="${fontHeader}" fillId="${fillHeader}" borderId="${borderThin}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="${borderThin}" xfId="0" applyBorder="1"/>`;
  const { xml: withCellXfs, startIndex: xfStart } = appendToCountedSection(withBorders, "cellXfs", cellXfsXml, 4);
  const STYLE = { title: xfStart, section: xfStart + 1, header: xfStart + 2, data: xfStart + 3 };

  stylesXml = withCellXfs;
  zip.file("xl/styles.xml", stylesXml);

  for (const spec of sheets) {
    const worksheetPath = await findWorksheetPath(zip, spec.sheetName);
    const worksheetFile = worksheetPath && zip.file(worksheetPath);
    if (!worksheetPath || !worksheetFile) continue;

    let xml = await worksheetFile.async("string");

    if (spec.titleRow) xml = styleCell(xml, `A${spec.titleRow}`, STYLE.title);
    for (const row of spec.sectionHeaderRows ?? []) xml = styleCell(xml, `A${row}`, STYLE.section);
    if (spec.tableHeader) {
      for (let c = 1; c <= spec.tableHeader.cols; c++) xml = styleCell(xml, `${columnLetter(c)}${spec.tableHeader.row}`, STYLE.header);
    }
    if (spec.dataGrid) {
      for (let r = spec.dataGrid.startRow; r <= spec.dataGrid.endRow; r++) {
        for (let c = 1; c <= spec.dataGrid.cols; c++) xml = styleCell(xml, `${columnLetter(c)}${r}`, STYLE.data);
      }
    }

    if (spec.freezeRows) {
      const pane =
        `<pane ySplit="${spec.freezeRows}" topLeftCell="A${spec.freezeRows + 1}" activePane="bottomLeft" state="frozen"/>` +
        `<selection pane="bottomLeft"/>`;
      xml = xml.replace(/<sheetView([^>]*)\/>/, `<sheetView$1>${pane}</sheetView>`);
    }

    if (spec.columnWidths.length && xml.includes("<sheetData>")) {
      const colsXml = `<cols>${spec.columnWidths
        .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
        .join("")}</cols>`;
      xml = xml.replace("<sheetData>", `${colsXml}<sheetData>`);
    }

    zip.file(worksheetPath, xml);
  }

  return zip.generateAsync({ type: "arraybuffer" });
}
