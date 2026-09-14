import type { Guest } from "@/lib/invitations";
import { resolveTemplateForGuest, type BroadcastFilter } from "@/lib/guests/messageTemplates";

interface ExportMassSendingCsvParams {
  eventSlug: string;
  guests: Guest[];
  broadcastFilter: BroadcastFilter;
  waTemplate: string;
  nudgeTemplate: string;
  infoTemplate: string;
  sharedGuestIds: string[];
}

/** Returns false (no-op) when there is nothing to export. */
export function exportMassSendingCsv({
  eventSlug,
  guests,
  broadcastFilter,
  waTemplate,
  nudgeTemplate,
  infoTemplate,
  sharedGuestIds,
}: ExportMassSendingCsvParams): boolean {
  if (guests.length === 0) {
    return false;
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://vitana.rsvp";

  let csvContent = "﻿";
  csvContent += "Nome,Telefone,Link do Convite,Mensagem\n";

  guests.forEach((g) => {
    const url = `${origin}/${eventSlug}/${g.slug}`;

    const template = resolveTemplateForGuest(
      g,
      broadcastFilter,
      { waTemplate, nudgeTemplate, infoTemplate },
      sharedGuestIds
    );
    const finalMsg = template.replace(/\{\{nome\}\}/g, g.name).replace(/\{\{link\}\}/g, url);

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

  const filterLabel =
    broadcastFilter === "NOT_SENT"
      ? "novos_envios"
      : broadcastFilter === "NUDGE"
      ? "lembretes"
      : broadcastFilter === "CONFIRMED"
      ? "confirmados"
      : "todos";

  a.setAttribute("download", `vitana_envio_massa_${filterLabel}.csv`);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(downloadUrl);
  return true;
}
