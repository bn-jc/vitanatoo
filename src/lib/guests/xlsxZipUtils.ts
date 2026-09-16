import type JSZip from "jszip";

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`${name}="([^"]*)"`));
  return m ? m[1] : null;
}

/**
 * Resolves a worksheet's zip-internal path (e.g. "xl/worksheets/sheet3.xml")
 * from its display name, by walking `xl/workbook.xml` -> its `.rels`. Shared
 * by every post-processor that needs to locate a sheet by name rather than
 * position (SheetJS numbers `sheetN.xml` by append order, not by name).
 */
export async function findWorksheetPath(zip: JSZip, sheetName: string): Promise<string | null> {
  const workbookFile = zip.file("xl/workbook.xml");
  const workbookRelsFile = zip.file("xl/_rels/workbook.xml.rels");
  if (!workbookFile || !workbookRelsFile) return null;

  const workbookXml = await workbookFile.async("string");
  const sheetTag = (workbookXml.match(/<sheet\b[^>]*\/>/g) ?? []).find((tag) => attr(tag, "name") === sheetName);
  const rId = sheetTag && attr(sheetTag, "r:id");
  if (!rId) return null;

  const workbookRelsXml = await workbookRelsFile.async("string");
  const relTag = (workbookRelsXml.match(/<Relationship\b[^>]*\/>/g) ?? []).find((tag) => attr(tag, "Id") === rId);
  const target = relTag && attr(relTag, "Target");
  if (!target) return null;

  return `xl/worksheets/${target.split("/").pop()}`;
}
