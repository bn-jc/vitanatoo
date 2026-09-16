import JSZip from "jszip";

/**
 * Forces Excel/LibreOffice to recalculate every formula on open. SheetJS
 * writes formula cells (`<f>...</f>`) without a cached `<v>` value, and
 * without this flag some viewers only recalculate on the next manual edit —
 * so a freshly downloaded workbook could otherwise show blank/stale numbers
 * until the user presses F9. No-ops if `xl/workbook.xml` is missing or
 * already declares a `<calcPr>`.
 */
export async function forceFullRecalcOnLoad(xlsxBuffer: ArrayBuffer): Promise<ArrayBuffer> {
  const zip = await JSZip.loadAsync(xlsxBuffer);

  const workbookFile = zip.file("xl/workbook.xml");
  if (!workbookFile) return xlsxBuffer;

  const workbookXml = await workbookFile.async("string");
  if (workbookXml.includes("<calcPr") || !workbookXml.includes("</workbook>")) return xlsxBuffer;

  zip.file("xl/workbook.xml", workbookXml.replace("</workbook>", '<calcPr calcId="0" fullCalcOnLoad="1"/></workbook>'));
  return zip.generateAsync({ type: "arraybuffer" });
}
