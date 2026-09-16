import { useState, type Dispatch, type SetStateAction } from "react";
import * as XLSX from "xlsx";
import {
  parseGuestRows,
  buildGuestExportRows,
  buildTableManagementRows,
  buildPainelRows,
  buildInstrucoesRows,
  GUEST_TEMPLATE_EXAMPLE_ROWS,
  CONVIDADOS_SHEET_NAME,
  TABLE_MANAGEMENT_SHEET_NAME,
  TABLE_MANAGEMENT_HEADER_ROW,
  type ParsedGuestRow,
  type SheetCell,
} from "@/lib/guests/bulkImportParsing";
import { addTableOccupancyChart } from "@/lib/guests/addTableOccupancyChart";
import { forceFullRecalcOnLoad } from "@/lib/guests/forceFullRecalcOnLoad";
import type { Guest, Table } from "@/lib/invitations";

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
  setGuests: Dispatch<SetStateAction<Guest[]>>;
  setTables: Dispatch<SetStateAction<Table[]>>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

/** Builds a multi-sheet .xlsx workbook from `sheets` and triggers a download —
 * Excel is what most guests-list owners actually have installed, unlike CSV
 * (which also mangles accented names without a UTF-8 BOM). Formula cells
 * (`{f: "..."}`) are always followed by a recalc-on-load pass, since Excel
 * needs that to compute them on a freshly generated file. When `chart` is
 * given, a native Excel bar chart is injected into that sheet afterwards
 * (SheetJS itself can only write cell data, not charts or calc settings). */
async function downloadXlsx(
  sheets: { name: string; rows: SheetCell[][] }[],
  fileName: string,
  chart?: { sheetName: string; headerRow: number; tableCount: number }
) {
  const workbook = XLSX.utils.book_new();
  sheets.forEach(({ name, rows }) => {
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, worksheet, name);
  });
  let buffer = XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  buffer = await forceFullRecalcOnLoad(buffer);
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
  setGuests,
  setTables,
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
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        if (!worksheet) {
          onError("Ficheiro inválido ou sem folhas de cálculo.");
          return;
        }

        const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1 });
        if (rows.length === 0) {
          onError("O ficheiro está vazio.");
          return;
        }

        const { guests: parsedGuests, errors, warnings } = parseGuestRows(rows);

        if (parsedGuests.length === 0 && errors.length === 0) {
          onError("Nenhum convidado válido encontrado no ficheiro.");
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

      const { createdGuests, updatedGuests, updatedTables } = await res.json();

      if (updatedTables) {
        setTables(updatedTables);
      }
      if (updatedGuests?.length) {
        const updatedById = new Map(updatedGuests.map((g: Guest) => [g.id, g]));
        setGuests((prev) => prev.map((g) => (updatedById.has(g.id) ? (updatedById.get(g.id) as Guest) : g)));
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

  const downloadTemplate = async () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://vitana.rsvp";
    const baseUrl = eventSlug ? `${origin}/${eventSlug}` : "";
    // The current guest list, plus a couple of blank-ID example rows at the
    // bottom showing the expected format for new entries — Painel/Gestão de
    // Mesas' formulas need real Convidados data to be meaningful, so a
    // template with zero real rows would just show a dashboard of zeros.
    const convidadosRows: SheetCell[][] = [...buildGuestExportRows(guests, tables, baseUrl), ...GUEST_TEMPLATE_EXAMPLE_ROWS];
    await downloadXlsx(
      [
        { name: "Instruções", rows: buildInstrucoesRows() },
        { name: "Painel", rows: buildPainelRows() },
        { name: CONVIDADOS_SHEET_NAME, rows: convidadosRows },
        { name: TABLE_MANAGEMENT_SHEET_NAME, rows: buildTableManagementRows(tables) },
      ],
      "template_convidados.xlsx",
      { sheetName: TABLE_MANAGEMENT_SHEET_NAME, headerRow: TABLE_MANAGEMENT_HEADER_ROW, tableCount: tables.length }
    );
  };

  const handleExport = async () => {
    if (guests.length === 0) {
      onError("Ainda não há convidados para exportar.");
      return;
    }
    const origin = typeof window !== "undefined" ? window.location.origin : "https://vitana.rsvp";
    const baseUrl = eventSlug ? `${origin}/${eventSlug}` : "";
    await downloadXlsx(
      [
        { name: "Instruções", rows: buildInstrucoesRows() },
        { name: "Painel", rows: buildPainelRows() },
        { name: CONVIDADOS_SHEET_NAME, rows: buildGuestExportRows(guests, tables, baseUrl) },
        { name: TABLE_MANAGEMENT_SHEET_NAME, rows: buildTableManagementRows(tables) },
      ],
      "convidados.xlsx",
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
    downloadTemplate,
  };
}
