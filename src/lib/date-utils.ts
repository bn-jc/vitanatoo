import type { Invitation } from "@/lib/invitations";

/**
 * Formats a date string to a localized Portuguese date string.
 * e.g. "2026-12-25T17:00:00.000Z" → "25 de dezembro de 2026"
 */
export function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return "Data a definir";
  return new Date(dateStr).toLocaleDateString("pt-PT", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Formats a date string with the full weekday name in Portuguese.
 * e.g. "2026-12-25" → "Sexta-feira, 25 de Dezembro de 2026"
 */
export function formatDateBeautifully(dateStr: string | undefined): string {
  if (!dateStr) return "Data a definir";
  try {
    const parts = dateStr.split("T")[0].split("-");
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const monthIdx = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);

      const d = new Date(year, monthIdx, day);
      if (isNaN(d.getTime())) return dateStr;

      const months = [
        "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
        "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
      ];
      const weekdays = [
        "Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira",
        "Quinta-feira", "Sexta-feira", "Sábado",
      ];

      return `${weekdays[d.getDay()]}, ${day} de ${months[monthIdx]} de ${year}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

/**
 * Generates a Google Calendar "add event" URL for the invitation.
 */
export function getGoogleCalendarUrl(inv: Invitation): string {
  if (!inv.eventDate) return "#";
  const date = new Date(inv.eventDate);
  const startStr = date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  const endStr = end.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const title = encodeURIComponent(`Casamento de ${inv.brideName} & ${inv.groomName}`);
  const location = encodeURIComponent(inv.location || "");
  const details = encodeURIComponent(
    `Convidamos-vos ao nosso casamento! Link: ${typeof window !== "undefined" ? window.location.href : ""}`
  );
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startStr}/${endStr}&details=${details}&location=${location}`;
}

/**
 * Generates a downloadable .ics calendar file data URI for the invitation.
 */
export function getIcsUrl(inv: Invitation): string {
  if (!inv.eventDate) return "#";
  const date = new Date(inv.eventDate);
  const startStr = date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  const endStr = end.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const title = `Casamento de ${inv.brideName} & ${inv.groomName}`;
  const location = inv.location || "";
  const description = `Convidamos-vos ao nosso casamento! Link do convite: ${typeof window !== "undefined" ? window.location.href : ""}`;

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Vitana//NONSGML Wedding Invite//EN",
    "BEGIN:VEVENT",
    `UID:${inv.id}@vitana.rsvp`,
    `DTSTART:${startStr}`,
    `DTEND:${endStr}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return `data:text/calendar;charset=utf-8,${encodeURIComponent(icsContent)}`;
}

/**
 * Generates an Outlook Web "add event" URL for the invitation.
 */
export function getOutlookUrl(inv: Invitation): string {
  if (!inv.eventDate) return "#";
  const date = new Date(inv.eventDate);
  const startStr = date.toISOString().split(".")[0] + "Z";
  const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  const endStr = end.toISOString().split(".")[0] + "Z";
  const title = encodeURIComponent(`Casamento de ${inv.brideName} & ${inv.groomName}`);
  const location = encodeURIComponent(inv.location || "");
  const details = encodeURIComponent(
    `Convidamos-vos ao nosso casamento! Link: ${typeof window !== "undefined" ? window.location.href : ""}`
  );
  return `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${title}&startdt=${startStr}&enddt=${endStr}&body=${details}&location=${location}`;
}
