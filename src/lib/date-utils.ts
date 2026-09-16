import type { Invitation, Guest } from "@/lib/invitations";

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
 * "Este convite é válido para 3 pessoas (2 adultos e 1 criança)." — null when
 * the invite is for a single guest, or when there's no guest context at all
 * (e.g. the couple's own unpersonalized preview link).
 */
export function getPartySizeText(guest?: Guest | null): string | null {
  if (!guest || !guest.count || guest.count <= 1) return null;
  const adults = guest.count - (guest.childrenCount || 0);
  let text = `Este convite é válido para ${guest.count} pessoas`;
  if (guest.childrenCount && guest.childrenCount > 0) {
    text += ` (${adults} ${adults === 1 ? "adulto" : "adultos"} e ${guest.childrenCount} ${guest.childrenCount === 1 ? "criança" : "crianças"})`;
  }
  return text + ".";
}

/** "Casamento de {groom} & {bride}" — the calendar event's title/summary. */
function getCalendarTitle(inv: Invitation): string {
  return `Casamento de ${inv.groomName} & ${inv.brideName}`;
}

function getInviteLink(): string {
  return typeof window !== "undefined" ? window.location.href : "";
}

/**
 * The calendar description's content as independent paragraphs (each an
 * array of lines): a dressed-up header (couple names, date, location), a
 * warm invite line, the guest's party size (when known), and the day's
 * schedule (when the program section is on). Kept structural, rather than
 * one flattened string, so each "add to calendar" builder below can lay out
 * lines/paragraphs the way its own target actually renders them.
 */
function getCalendarParagraphs(inv: Invitation, guest?: Guest | null): string[][] {
  const header = [`💍 ${getCalendarTitle(inv)}`];
  if (inv.eventDate) header.push(formatDateBeautifully(inv.eventDate));
  if (inv.location) header.push(`📍 ${inv.location}`);

  const paragraphs: string[][] = [
    header,
    ["Convidamos-vos com todo o carinho para celebrarmos este dia especial convosco!"],
  ];

  const partySizeText = getPartySizeText(guest);
  if (partySizeText) paragraphs.push([`👥 ${partySizeText}`]);

  if (inv.showProgram && inv.programItems?.length) {
    const program = ["🗓️ Programa do Dia"];
    for (const item of inv.programItems) {
      const label = [item.time, item.title].filter(Boolean).join(" — ");
      program.push(item.location ? `${label} (${item.location})` : label);
    }
    paragraphs.push(program);
  }

  paragraphs.push([`🔗 Ver convite: ${getInviteLink()}`]);
  return paragraphs;
}

/**
 * Plain-text `details` body for Google Calendar's "add event" link — Google
 * renders bare `\n` line breaks (and auto-links bare URLs) as-is, so
 * paragraphs are just joined on blank lines.
 */
function buildGoogleCalendarDetails(inv: Invitation, guest?: Guest | null): string {
  return getCalendarParagraphs(inv, guest)
    .map((p) => p.join("\n"))
    .join("\n\n");
}

/**
 * Plain-text `body` for the Outlook Web compose deeplink — unlike Google,
 * Outlook's deeplink parser collapses a bare `\n`/`\r\n` and ignores HTML
 * tags in `body`; it only breaks a line on a CRLF *followed by a space*.
 * https://learn.microsoft.com/en-us/answers/questions/4553653
 */
function buildOutlookCalendarDetails(inv: Invitation, guest?: Guest | null): string {
  const lineBreak = "\r\n ";
  return getCalendarParagraphs(inv, guest)
    .map((p) => p.join(lineBreak))
    .join(lineBreak + lineBreak);
}

/** Escapes reserved characters for an RFC 5545 TEXT value (e.g. DESCRIPTION). */
function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/**
 * RFC 5545 `DESCRIPTION` value for the .ics file — reserved characters
 * escaped and real newlines encoded as the literal two-character `\n`
 * escape sequence the spec requires for TEXT values.
 */
function buildIcsCalendarDescription(inv: Invitation, guest?: Guest | null): string {
  const plain = getCalendarParagraphs(inv, guest)
    .map((p) => p.join("\n"))
    .join("\n\n");
  return escapeIcsText(plain);
}

/**
 * Generates a Google Calendar "add event" URL for the invitation.
 */
export function getGoogleCalendarUrl(inv: Invitation, guest?: Guest | null): string {
  if (!inv.eventDate) return "#";
  const date = new Date(inv.eventDate);
  const startStr = date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  const endStr = end.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const title = encodeURIComponent(getCalendarTitle(inv));
  const location = encodeURIComponent(inv.location || "");
  const details = encodeURIComponent(buildGoogleCalendarDetails(inv, guest));
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startStr}/${endStr}&details=${details}&location=${location}`;
}

/**
 * Generates a downloadable .ics calendar file data URI for the invitation.
 */
export function getIcsUrl(inv: Invitation, guest?: Guest | null): string {
  if (!inv.eventDate) return "#";
  const date = new Date(inv.eventDate);
  const startStr = date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  const endStr = end.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const title = getCalendarTitle(inv);
  const location = inv.location || "";
  const description = buildIcsCalendarDescription(inv, guest);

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
export function getOutlookUrl(inv: Invitation, guest?: Guest | null): string {
  if (!inv.eventDate) return "#";
  const date = new Date(inv.eventDate);
  const startStr = date.toISOString().split(".")[0] + "Z";
  const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  const endStr = end.toISOString().split(".")[0] + "Z";
  const title = encodeURIComponent(getCalendarTitle(inv));
  const location = encodeURIComponent(inv.location || "");
  const details = encodeURIComponent(buildOutlookCalendarDetails(inv, guest));
  return `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${title}&startdt=${startStr}&enddt=${endStr}&body=${details}&location=${location}`;
}
