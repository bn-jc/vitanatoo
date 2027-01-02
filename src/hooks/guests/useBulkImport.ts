import { useState, type Dispatch, type SetStateAction } from "react";
import {
  parseGuestRows,
  GUEST_EXPORT_HEADERS,
  buildGuestExportRows,
  buildTableManagementRows,
  buildPainelRows,
  buildInstrucoesRows,
  GUEST_TEMPLATE_EXAMPLE_ROWS,
  pickGuestSheet,
  CONVIDADOS_SHEET_NAME,
  TABLE_MANAGEMENT_SHEET_NAME,
  TABLE_MANAGEMENT_HEADER_ROW,
  type ParsedGuestRow,
  type SheetCell,
} from "@/lib/guests/bulkImportParsing";
import type { SheetFormattingSpec } from "@/lib/guests/applyWorkbookFormatting";
import type { Guest, GuestGroup, Table } from "@/lib/invitations";

/** Builds the title/header/border/column-width formatting shared by both
 * downloads. `convidadosRowCount` is that sheet's total row count
 * (including its own header row), which varies between the export (just
 * the real guests) and the template (real guests + example rows). */
function buildFormattingSpecs(convidadosRowCount: number, tableCount: number): SheetFormattingSpec[] {
  return [
    { sheetName: "Instruções", columnWidths: [100], titleRow: 1, sectionHeaderRows: [9, 14] },
    { sheetName: "Painel", columnWidths: [30, 16], titleRow: 1, sectionHeaderRows: [3, 10, 15] },
    {
      sheetName: CONVIDADOS_SHEET_NAME,
      columnWidths: [10, 24, 14, 10, 16, 34, 14, 40, 8, 40, 20, 14],
      tableHeader: { row: 1, cols: GUEST_EXPORT_HEADERS.length },
      dataGrid: { startRow: 2, endRow: convidadosRowCount, cols: GUEST_EXPORT_HEADERS.length },
      freezeRows: 1,
    },
    {
      sheetName: TABLE_MANAGEMENT_SHEET_NAME,
      columnWidths: [20, 12, 12, 10, 14, 16],
      titleRow: 1,
      tableHeader: { row: TABLE_MANAGEMENT_HEADER_ROW, cols: 6 },
      dataGrid: { startRow: TABLE_MANAGEMENT_HEADER_ROW + 1, endRow: TABLE_MANAGEMENT_HEADER_ROW + tableCount, cols: 6 },
      freezeRows: TABLE_MANAGEMENT_HEADER_ROW,
    },
  ];
}

export interface ImportPreview {
  show: boolean;
  guests: ParsedGuestRow[];
  fileName: string;
  errors: string[];
  warnings: string[];
}

interface UseBulkImportParams {
  invitationId: string;
  eventSlug: string;
  guests: Guest[];
  tables: Table[];
  groups: GuestGroup[];
  setGuests: Dispatch<SetStateAction<Guest[]>>;
  setTables: Dispatch<SetStateAction<Table[]>>;
  setGroups: Dispatch<SetStateAction<GuestGroup[]>>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

/** Builds a multi-sheet .xlsx workbook from `sheets` and triggers a download —
 * Excel is what most guests-list owners actually have installed, unlike CSV
 * (which also mangles accented names without a UTF-8 BOM). Formula cells
 * (`{f: "..."}`) are always followed by a recalc-on-load pass, since Excel
 * needs that to compute them on a freshly generated file. `formatting`
 * applies title/header/border/column-width styling (SheetJS's free build
 * can only write cell data, not styles). When `chart` is given, a native
 * Excel bar chart is injected into that sheet afterwards. */
async function downloadXlsx(
  sheets: { name: string; rows: SheetCell[][] }[],
  fileName: string,
  formatting: SheetFormattingSpec[],
  chart?: { sheetName: string; headerRow: number; tableCount: number }
) {
  // Fetched only when someone exports: these weigh more than the guest list itself.
  const [XLSX, { forceFullRecalcOnLoad }, { applyWorkbookFormatting }, { addTableOccupancyChart }] = await Promise.all([
    import("xlsx"), import("@/lib/guests/forceFullRecalcOnLoad"), import("@/lib/guests/applyWorkbookFormatting"), import("@/lib/guests/addTableOccupancyChart"),
  ]);
  const workbook = XLSX.utils.book_new();
  sheets.forEach(({ name, rows }) => {
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, worksheet, name);
  });
  let buffer = XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  buffer = await forceFullRecalcOnLoad(buffer);
  buffer = await applyWorkbookFormatting(buffer, formatting);
  if (chart) {
    buffer = await addTableOccupancyChart(buffer, chart);
  }
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.setAttribute("hidden", "");
  a.setAttribute("href", url);
  a.setAttribute("download", fileName);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function useBulkImport({
  invitationId,
  eventSlug,
  guests,
  tables,
  groups,
  setGuests,
  setTables,
  setGroups,
  onSuccess,
  onError,
}: UseBulkImportParams) {
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [importing, setImporting] = useState(false);

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const XLSX = await import("xlsx");
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const { sheetName, warning: sheetWarning } = pickGuestSheet(workbook.SheetNames);
        const worksheet = sheetName ? workbook.Sheets[sheetName] : undefined;
        if (!worksheet) {
          onError("Ficheiro inválido ou sem folhas de cálculo.");
          return;
        }

        const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1 });
        if (rows.length === 0) {
          onError(sheetWarning ? `A folha "${sheetName}" está vazia. ${sheetWarning}` : "O ficheiro está vazio.");
          return;
        }

        const parsed = parseGuestRows(rows);
        const { guests: parsedGuests, errors } = parsed;
        const warnings = sheetWarning ? [sheetWarning, ...parsed.warnings] : parsed.warnings;

        if (parsedGuests.length === 0 && errors.length === 0) {
          onError(sheetWarning ? `Nenhum convidado válido encontrado. ${sheetWarning}` : "Nenhum convidado válido encontrado no ficheiro.");
          return;
        }

        setImportPreview({
          show: true,
          guests: parsedGuests,
          fileName: file.name,
          errors,
          warnings,
        });
      } catch (err) {
        console.error("Error parsing bulk upload:", err);
        onError("Erro ao processar o ficheiro. Certifique-se de que é um formato válido (.csv, .xls ou .xlsx).");
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleConfirmImport = async () => {
    if (!importPreview || importPreview.guests.length === 0) return;
    setImporting(true);

    try {
      const res = await fetch(`/api/guests/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitationId,
          guests: importPreview.guests,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Erro de rede (status ${res.status})`);
      }

      const { createdGuests, updatedGuests, updatedTables, updatedGroups } = await res.json();

      if (updatedTables) {
        setTables(updatedTables);
      }
      if (updatedGroups) {
        setGroups(updatedGroups);
      }
      if (updatedGuests?.length) {
        const updatedById = new Map(updatedGuests.map((g: Guest) => [g.id, g]));
        setGuests((prev) => prev.map((g) => (updatedById.has(g.id) ? { ...g, ...(updatedById.get(g.id) as Guest) } : g)));
      }
      if (createdGuests?.length) {
        setGuests((prev) => [...prev, ...createdGuests]);
      }
      const total = (createdGuests?.length ?? 0) + (updatedGuests?.length ?? 0);
      if (total > 0) {
        const parts = [];
        if (createdGuests?.length) parts.push(`${createdGuests.length} adicionados`);
        if (updatedGuests?.length) parts.push(`${updatedGuests.length} atualizados`);
        onSuccess(`Importação concluída: ${parts.join(", ")}.`);
      }
      setImportPreview(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao importar convidados.");
    } finally {
      setImporting(false);
    }
  };

  // One download for both jobs: the current guest list (to edit and
  // re-import), or — before there are any guests — a template with a couple
  // of blank-ID example rows showing the expected format, so Painel/Gestão
  // de Mesas' formulas have something to show. The examples are never added
  // next to real guests: re-imported unedited, they'd become real guests.
  const handleExport = async () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const baseUrl = eventSlug ? `${origin}/${eventSlug}` : "";
    const convidadosRows: SheetCell[][] = [
      ...buildGuestExportRows(guests, tables, baseUrl, groups), // header row + one row per guest
      ...(guests.length === 0 ? GUEST_TEMPLATE_EXAMPLE_ROWS : []),
    ];
    await downloadXlsx(
      [
        { name: "Instruções", rows: buildInstrucoesRows() },
        { name: "Painel", rows: buildPainelRows() },
        { name: CONVIDADOS_SHEET_NAME, rows: convidadosRows },
        { name: TABLE_MANAGEMENT_SHEET_NAME, rows: buildTableManagementRows(tables) },
      ],
      "convidados.xlsx",
      buildFormattingSpecs(convidadosRows.length, tables.length),
      { sheetName: TABLE_MANAGEMENT_SHEET_NAME, headerRow: TABLE_MANAGEMENT_HEADER_ROW, tableCount: tables.length }
    );
  };

  return {
    importPreview,
    setImportPreview,
    handleExport,
    importing,
    handleBulkUpload,
    handleConfirmImport,
  };
}
