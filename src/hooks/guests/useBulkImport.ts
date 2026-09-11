import { useState, type Dispatch, type SetStateAction } from "react";
import * as XLSX from "xlsx";
import { parseGuestRows, type ParsedGuestRow } from "@/lib/guests/bulkImportParsing";
import type { Guest, Invitation, Table } from "@/lib/invitations";

export interface ImportPreview {
  show: boolean;
  guests: ParsedGuestRow[];
  fileName: string;
  errors: string[];
  warnings: string[];
}

interface UseBulkImportParams {
  invitationId: string;
  inv: Invitation | null;
  guests: Guest[];
  setGuests: Dispatch<SetStateAction<Guest[]>>;
  setTables: Dispatch<SetStateAction<Table[]>>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export function useBulkImport({
  invitationId,
  inv,
  guests,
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

        const currentTotal = guests.reduce((sum, g) => sum + g.count, 0);
        const guestLimit = inv?.tier === "tier1" ? 100 : inv?.tier === "tier2" ? 250 : Infinity;
        const tierName = inv?.tier === "tier1" ? "Básico" : "Standard";

        const { guests: parsedGuests, errors, warnings } = parseGuestRows(
          rows,
          currentTotal,
          guestLimit,
          tierName
        );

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

      const { finalGuests, updatedTables } = await res.json();

      if (updatedTables) {
        setTables(updatedTables);
      }
      if (finalGuests) {
        setGuests((prev) => [...prev, ...finalGuests]);
        onSuccess(`${finalGuests.length} convidados importados com sucesso!`);
      }
      setImportPreview(null);
    } catch (err: any) {
      onError(err.message || "Erro ao importar convidados.");
    } finally {
      setImporting(false);
    }
  };

  const downloadCSVTemplate = () => {
    const csv =
      "Nome,Telefone,Pessoas,Mesa,Mensagem\nJoão Silva,841234567,2,Mesa 1,Estamos muito felizes por partilhar este momento convosco!\nMaria Oliveira,,1,Mesa 2,";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("hidden", "");
    a.setAttribute("href", url);
    a.setAttribute("download", "template_convidados.csv");
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return {
    importPreview,
    setImportPreview,
    importing,
    handleBulkUpload,
    handleConfirmImport,
    downloadCSVTemplate,
  };
}
