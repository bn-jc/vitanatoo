import type { Guest, Invitation, Table } from "@/lib/invitations";
import { guestMessageText } from "@/lib/guests/messageTemplates";

interface ExportMassSendingCsvParams {
  inv: Invitation;
  guests: Guest[];
  /** For the table in a confirmed guest's message, once revealed. */
  tables: Pick<Table, "id" | "name">[];
  /** Short, filename-safe label describing what's being exported (e.g. the
   * active bucket or "selecionados") — used only for the download filename. */
  label: string;
}

/**
 * One quoted CSV cell. A value starting with =, +, -, @ (or a tab/carriage
 * return before one) is read as a formula by Excel/LibreOffice/Sheets, so a
 * guest named "=HYPERLINK(...)" would run when the couple opens the file
 * ("CSV injection"). Those get a leading apostrophe, which makes the cell
 * plain text. A phone number ("+351 912 345 678") is left alone: it's only
 * digits, nothing to run.
 */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) && !/^[+-]?[\d\s().]+$/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** A CSV of each guest's link and message, to send by hand: the same text
 * as the approved WhatsApp template they'd get (guestMessageText()).
 * Returns false (no-op) when there is nothing to export. */
export function exportMassSendingCsv({
  inv,
  guests,
  tables,
  label,
}: ExportMassSendingCsvParams): boolean {
  if (guests.length === 0) {
    return false;
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";

  let csvContent = "﻿";
  csvContent += "Nome,Telefone,Link do Convite,Mensagem\n";

  guests.forEach((g) => {
    const url = `${origin}/${inv.slug ?? ""}/${g.slug}`;
    const finalMsg = guestMessageText(inv, g, { tables, origin });

    csvContent += `${[g.name, g.phone || "", url, finalMsg].map(csvCell).join(",")}\n`;
  });

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const downloadUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = downloadUrl;

  const safeLabel = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "convidados";
  a.setAttribute("download", `vitana_envio_massa_${safeLabel}.csv`);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(downloadUrl);
  return true;
}
