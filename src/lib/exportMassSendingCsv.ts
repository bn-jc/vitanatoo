import type { Guest } from "@/lib/invitations";
import { resolveTemplateForGuest, type MessageTemplates } from "@/lib/guests/messageTemplates";
import { fillCompanionsPlaceholder } from "@/lib/companion-names";

interface ExportMassSendingCsvParams {
  eventSlug: string;
  guests: Guest[];
  /** Short, filename-safe label describing what's being exported (e.g. the
   * active bucket or "selecionados") — used only for the download filename. */
  label: string;
  templates: MessageTemplates;
  /** "Michael & Sarah", for the {{casal}} placeholder — see formatCoupleNames(). */
  coupleNames?: string;
}

/** Returns false (no-op) when there is nothing to export. */
export function exportMassSendingCsv({
  eventSlug,
  guests,
  label,
  templates,
  coupleNames = "",
}: ExportMassSendingCsvParams): boolean {
  if (guests.length === 0) {
    return false;
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";

  let csvContent = "﻿";
  csvContent += "Nome,Telefone,Link do Convite,Mensagem\n";

  guests.forEach((g) => {
    const url = `${origin}/${eventSlug}/${g.slug}`;

    const template = resolveTemplateForGuest(g, templates);
    const finalMsg = fillCompanionsPlaceholder(
      template.replace(/\{\{nome\}\}/g, g.name).replace(/\{\{link\}\}/g, url).replace(/\{\{casal\}\}/g, coupleNames),
      g.companionNames,
    );

    const escapedName = `"${g.name.replace(/"/g, '""')}"`;
    const escapedPhone = `"${(g.phone || "").replace(/"/g, '""')}"`;
    const escapedUrl = `"${url.replace(/"/g, '""')}"`;
    const escapedMsg = `"${finalMsg.replace(/"/g, '""')}"`;

    csvContent += `${escapedName},${escapedPhone},${escapedUrl},${escapedMsg}\n`;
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
