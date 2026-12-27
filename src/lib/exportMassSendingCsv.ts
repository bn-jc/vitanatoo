import type { Guest, Invitation, Table } from "@/lib/invitations";
import { guestMessageText } from "@/lib/guests/messageTemplates";
import { guestPhones } from "@/lib/guest-phones";
import { guestPath } from "@/lib/customer-handle";

interface ExportMassSendingCsvParams {
  inv: Invitation;
  guests: Guest[];
  /** For the table in a confirmed guest's message, once revealed. */
  tables: Pick<Table, "id" | "name">[];
  /** Short, filename-safe label describing what's being exported (e.g. the
   * active bucket or "selecionados") — used only for the download filename. */
  label: string;
}

/** A CSV of each guest's link and message, to send by hand: the same text
 * as the approved WhatsApp template they'd get (guestMessageText()).
 * A guest with two numbers gets a line for each.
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
    const url = `${origin}${guestPath(inv, g.slug)}`;
    const finalMsg = guestMessageText(inv, g, { tables, origin });

    const escapedName = `"${g.name.replace(/"/g, '""')}"`;
    const escapedUrl = `"${url.replace(/"/g, '""')}"`;
    const escapedMsg = `"${finalMsg.replace(/"/g, '""')}"`;

    const phones = guestPhones(g);
    for (const phone of phones.length > 0 ? phones : [""]) {
      const escapedPhone = `"${phone.replace(/"/g, '""')}"`;
      csvContent += `${escapedName},${escapedPhone},${escapedUrl},${escapedMsg}\n`;
    }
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
