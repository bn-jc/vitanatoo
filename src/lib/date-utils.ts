import type { Invitation, Guest } from "@/lib/invitations";
import { eventName, invitationNames } from "@/lib/couple-names";
import { isBirthday } from "@/lib/invitation-types";
import { peopleComing, isComingWithFewer } from "@/lib/guests/attending";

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

/** The same with the day of the week, for a guest planning around it: "sexta-feira, 25 de dezembro de 2026". */
export function formatDateWithWeekday(dateStr: string | undefined | null): string {
  if (!dateStr) return "Data a definir";
  return new Date(dateStr).toLocaleDateString("pt-PT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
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
 * "Este convite é válido para 3 pessoas." — null when the invite is for a
 * single guest, or when there's no guest context at all (e.g. the couple's
 * own unpersonalized preview link).
 */
export function getPartySizeText(guest?: Guest | null): string | null {
  if (!guest || !guest.count || guest.count <= 1) return null;
  return `Este convite é válido para ${guest.count} pessoas.`;
}

/** "Válido para 3 pessoas": getPartySizeText()'s short form, for the splash.
 * Same rule: nothing for a guest invited alone. */
export function getShortPartySizeText(count?: number | null): string | null {
  if (!count || count <= 1) return null;
  return `Válido para ${count} pessoas`;
}

/** "Bruno & Ana", in the invitation's chosen name order. */
function getCoupleNames(inv: Invitation): string {
  return invitationNames(inv);
}

/** "Casamento de {groom} & {bride}" / "Aniversário da Ayla" — the calendar event's title/summary. */
function getCalendarTitle(inv: Invitation): string {
  if (isBirthday(inv)) return eventName(inv);
  return `Casamento de ${getCoupleNames(inv)}`;
}

/**
 * The owner's editable calendar message, with placeholders left as-is for
 * `{{convidados}}`/`{{programa}}` to stay on their own line — see
 * DEFAULT_CALENDAR_MESSAGE's placeholder reference below.
 */
export const DEFAULT_CALENDAR_MESSAGE = `💍 Casamento de {{casal}}
{{data}}
📍 {{local}}

Convidamos-vos com todo o carinho para celebrarmos este dia especial convosco!

{{convidados}}

{{programa}}

🔗 Ver convite: {{link}}`;

/** A birthday's default calendar message: the same placeholders ({{casal}}
 * is the birthday person's name), in a birthday's words. */
export const DEFAULT_BIRTHDAY_CALENDAR_MESSAGE = `🎂 Aniversário de {{casal}}
{{data}}
📍 {{local}}

Venha celebrar connosco este dia especial!

{{convidados}}

{{programa}}

🔗 Ver convite: {{link}}`;

/** The calendar message an invitation uses when it has none of its own. */
export function defaultCalendarMessage(inv: { type?: string | null }): string {
  return isBirthday(inv) ? DEFAULT_BIRTHDAY_CALENDAR_MESSAGE : DEFAULT_CALENDAR_MESSAGE;
}

/** Every placeholder DEFAULT_CALENDAR_MESSAGE supports, for the Settings UI. */
export const CALENDAR_MESSAGE_PLACEHOLDERS = [
  { token: "{{casal}}", label: "Nomes do casal", example: "Bruno & Ana" },
  { token: "{{data}}", label: "Data do evento", example: "Sexta-feira, 25 de Dezembro de 2026" },
  { token: "{{local}}", label: "Local do evento", example: "Maputo" },
  { token: "{{convidados}}", label: "Número de convidados (do link do convidado)", example: "Este convite é válido para 3 pessoas." },
  { token: "{{programa}}", label: "Programa do dia", example: "16:00 — Cerimónia (Igreja Central)" },
  { token: "{{link}}", label: "Link do convite", example: "https://vitana.rsvp/..." },
] as const;

export interface CalendarMessageVariant {
  id: string;
  label: string;
  icon: string;
  description: string;
  template: string;
}

/**
 * Ready-made starting points for the Settings > Texts editor, one tap away
 * from DEFAULT_CALENDAR_MESSAGE's tone — each is a full template using the
 * same placeholders, not just a different opening line, so switching styles
 * also reshuffles which details get emphasized.
 */
export const CALENDAR_MESSAGE_VARIANTS: CalendarMessageVariant[] = [
  {
    id: "caloroso",
    label: "Caloroso",
    icon: "😊",
    description: "Tom acolhedor e simples — o padrão da aplicação.",
    template: DEFAULT_CALENDAR_MESSAGE,
  },
  {
    id: "formal",
    label: "Formal",
    icon: "👔",
    description: "Tom respeitoso e elegante, ideal para casamentos clássicos.",
    template: `💍 Casamento de {{casal}}
{{data}}
📍 {{local}}

É com grande honra que vos convidamos a celebrar este momento connosco.

{{convidados}}

{{programa}}

🔗 Ver convite: {{link}}`,
  },
  {
    id: "romantico",
    label: "Romântico",
    icon: "💕",
    description: "Foco na história de amor do casal.",
    template: `💍 {{casal}}
{{data}}
📍 {{local}}

O amor uniu-nos, e nada tornaria este dia mais especial do que celebrá-lo convosco.

{{convidados}}

{{programa}}

🔗 Ver convite: {{link}}`,
  },
  {
    id: "divertido",
    label: "Divertido",
    icon: "🎉",
    description: "Tom animado e cheio de energia.",
    template: `💍 {{casal}} vão casar! 🎉
{{data}}
📍 {{local}}

Prepara a roupa boa — vai haver festa, e não é a mesma coisa sem ti! 🥳

{{convidados}}

{{programa}}

🔗 Confirma aqui: {{link}}`,
  },
];

/** The same starting points in a birthday's words. */
export const BIRTHDAY_CALENDAR_MESSAGE_VARIANTS: CalendarMessageVariant[] = [
  {
    id: "caloroso",
    label: "Caloroso",
    icon: "😊",
    description: "Tom acolhedor e simples — o padrão da aplicação.",
    template: DEFAULT_BIRTHDAY_CALENDAR_MESSAGE,
  },
  {
    id: "formal",
    label: "Formal",
    icon: "👔",
    description: "Tom respeitoso e elegante.",
    template: `🎂 Aniversário de {{casal}}
{{data}}
📍 {{local}}

Temos o prazer de vos convidar a celebrar este aniversário connosco.

{{convidados}}

{{programa}}

🔗 Ver convite: {{link}}`,
  },
  {
    id: "divertido",
    label: "Divertido",
    icon: "🎉",
    description: "Tom animado e cheio de energia.",
    template: `🎈 Festa de {{casal}}! 🎉
{{data}}
📍 {{local}}

Vai haver bolo, música e muita alegria. Só faltas tu! 🥳

{{convidados}}

{{programa}}

🔗 Confirma aqui: {{link}}`,
  },
];

/** The styles offered for this invitation's calendar message. */
export function calendarMessageVariants(inv: { type?: string | null }): CalendarMessageVariant[] {
  return isBirthday(inv) ? BIRTHDAY_CALENDAR_MESSAGE_VARIANTS : CALENDAR_MESSAGE_VARIANTS;
}

/** "🗓️ Programa do Dia\n16:00 — Cerimónia (Igreja Central)\n..." — empty when the program section is off. */
export function buildProgramText(inv: Invitation): string {
  if (!inv.showProgram || !inv.programItems?.length) return "";
  const lines = ["🗓️ Programa do Dia"];
  for (const item of inv.programItems) {
    const label = [item.time, item.title].filter(Boolean).join(" — ");
    lines.push(item.location ? `${label} (${item.location})` : label);
  }
  return lines.join("\n");
}

function renderCalendarTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => vars[key] ?? "");
}

/**
 * Collapses the blank lines/paragraphs a placeholder like `{{convidados}}`
 * leaves behind when it resolves to "" (no guest, program off, etc.), so the
 * rendered message never shows stray gaps regardless of where the owner put
 * the placeholder in their template.
 */
function normalizeCalendarText(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((paragraph) =>
      paragraph
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .join("\n")
    )
    .filter((paragraph) => paragraph.length > 0)
    .join("\n\n");
}

/**
 * The calendar description's content — the owner's template (or
 * DEFAULT_CALENDAR_MESSAGE) with placeholders substituted — as plain text,
 * paragraphs separated by a blank line. Each "add to calendar" builder below
 * re-lays this out the way its own target actually renders line breaks.
 */
function buildCalendarText(inv: Invitation, guest: Guest | null | undefined, link: string): string {
  const template = inv.calendarMessage?.trim() || defaultCalendarMessage(inv);
  // A guest who confirmed for fewer than invited: how many are coming.
  const partySizeText = guest && isComingWithFewer(guest)
    ? `Vêm ${peopleComing(guest)} das ${guest.count} pessoas convidadas.`
    : getPartySizeText(guest);
  const vars: Record<string, string> = {
    casal: getCoupleNames(inv),
    data: inv.eventDate ? formatDateBeautifully(inv.eventDate) : "",
    local: inv.location || "",
    convidados: partySizeText ? `👥 ${partySizeText}` : "",
    programa: buildProgramText(inv),
    link,
  };
  return normalizeCalendarText(renderCalendarTemplate(template, vars));
}

/**
 * Plain-text `details` body for Google Calendar's "add event" link — Google
 * renders bare `\n` line breaks (and auto-links bare URLs) as-is.
 */
function buildGoogleCalendarDetails(inv: Invitation, guest: Guest | null | undefined, link: string): string {
  return buildCalendarText(inv, guest, link);
}

/**
 * Plain-text `body` for the Outlook Web compose deeplink — unlike Google,
 * Outlook's deeplink parser collapses a bare `\n`/`\r\n` and ignores HTML
 * tags in `body`; it only breaks a line on a CRLF *followed by a space*.
 * https://learn.microsoft.com/en-us/answers/questions/4553653
 */
function buildOutlookCalendarDetails(inv: Invitation, guest: Guest | null | undefined, link: string): string {
  const lineBreak = "\r\n ";
  return buildCalendarText(inv, guest, link)
    .split("\n\n")
    .map((paragraph) => paragraph.split("\n").join(lineBreak))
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
function buildIcsCalendarDescription(inv: Invitation, guest: Guest | null | undefined, link: string): string {
  return escapeIcsText(buildCalendarText(inv, guest, link));
}

/**
 * Generates a Google Calendar "add event" URL for the invitation. `link` fills
 * the message's {{link}}: the page the guest is on, which only the browser
 * knows, so the caller passes it (empty on the server).
 */
export function getGoogleCalendarUrl(inv: Invitation, guest?: Guest | null, link = ""): string {
  if (!inv.eventDate) return "#";
  const date = new Date(inv.eventDate);
  const startStr = date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  const endStr = end.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const title = encodeURIComponent(getCalendarTitle(inv));
  const location = encodeURIComponent(inv.location || "");
  const details = encodeURIComponent(buildGoogleCalendarDetails(inv, guest, link));
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startStr}/${endStr}&details=${details}&location=${location}`;
}

/**
 * Generates a downloadable .ics calendar file data URI for the invitation.
 */
export function getIcsUrl(inv: Invitation, guest?: Guest | null, link = ""): string {
  if (!inv.eventDate) return "#";
  const date = new Date(inv.eventDate);
  const startStr = date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  const endStr = end.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const title = getCalendarTitle(inv);
  const location = inv.location || "";
  const description = buildIcsCalendarDescription(inv, guest, link);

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
export function getOutlookUrl(inv: Invitation, guest?: Guest | null, link = ""): string {
  if (!inv.eventDate) return "#";
  const date = new Date(inv.eventDate);
  const startStr = date.toISOString().split(".")[0] + "Z";
  const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  const endStr = end.toISOString().split(".")[0] + "Z";
  const title = encodeURIComponent(getCalendarTitle(inv));
  const location = encodeURIComponent(inv.location || "");
  const details = encodeURIComponent(buildOutlookCalendarDetails(inv, guest, link));
  return `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${title}&startdt=${startStr}&enddt=${endStr}&body=${details}&location=${location}`;
}

/** A relative time in Portuguese, e.g. "há 5 min", "há 2h", "ontem"; a short date beyond a week. */
export function formatRelativeTime(dateStr: string, now: number = Date.now()): string {
  const diff = now - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "agora mesmo";
  if (mins < 60) return `há ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "ontem";
  if (days < 7) return `há ${days} dias`;
  return new Date(dateStr).toLocaleDateString("pt-PT", { day: "numeric", month: "short" });
}

/** True when both dates fall on the same UTC calendar day — how the daily /api/cron jobs decide "today". */
export function isSameUtcDay(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}
