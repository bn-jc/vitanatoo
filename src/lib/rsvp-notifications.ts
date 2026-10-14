import { formatDate } from "@/lib/date-utils";
import { formatCoupleNames } from "@/lib/couple-names";
import { fillCompanionsPlaceholder } from "@/lib/companion-names";

export interface RsvpMessageInput {
  guestName: string;
  brideName: string;
  groomName: string;
  /** Invitation.nameOrder — who's named first. */
  nameOrder?: string | null;
  eventDate: Date | null;
  location: string | null;
  /** Pre-formatted "🗓️ Programa do Dia\n..." block (see buildProgramText in date-utils.ts), or "" when the program section is off. Only ever appended to the confirmed message — a decline isn't the moment to sell the schedule. */
  programText?: string;
  /** Invitation.rsvpConfirmedTemplate / rsvpDeclinedTemplate. Null or blank = the built-in message below. */
  template?: string | null;
  /** Guest.companionNames, for {{acompanhantes}} ("com Rui e Sara"). */
  companionNames?: string | null;
}

/**
 * The couple's own text for these replies, edited in Settings > Secções >
 * Confirmar Presença. What the editor shows before they change anything;
 * sending still uses the built-in builders below while the template is null,
 * since those drop the date/location clause when either is missing.
 */
export const DEFAULT_RSVP_CONFIRMED_TEMPLATE =
  "Olá {{nome}}! ✅ A tua presença no casamento de *{{casal}}* está confirmada, no dia {{data}}, em {{local}}. Estamos muito felizes por celebrar este dia contigo! 💍\n\n{{programa}}";
export const DEFAULT_RSVP_DECLINED_TEMPLATE =
  "Olá {{nome}}, obrigado por nos avisares. Lamentamos que não possas estar no casamento de *{{casal}}*, no dia {{data}}, em {{local}}, mas ficamos com o teu carinho no coração. 💛";

/** Every placeholder the reply templates support, for the Settings UI. {{programa}} is only filled in on a confirmation. */
export const RSVP_MESSAGE_PLACEHOLDERS = [
  { token: "{{nome}}", label: "Nome do convidado" },
  { token: "{{casal}}", label: "Nomes do casal" },
  { token: "{{data}}", label: "Data do casamento" },
  { token: "{{local}}", label: "Local do casamento" },
  { token: "{{programa}}", label: "Programa do dia (só na confirmação)" },
  { token: "{{acompanhantes}}", label: "Quem vem com o convidado («com Rui e Sara»)" },
] as const;

/**
 * Fills in a custom template. Unknown placeholders go blank, and so do the
 * blank lines a placeholder that resolved to "" (no program, no location…)
 * leaves behind.
 */
export function renderRsvpTemplate(template: string, input: RsvpMessageInput, withProgram: boolean): string {
  const vars: Record<string, string> = {
    nome: input.guestName,
    casal: formatCoupleNames(input.groomName, input.brideName, input.nameOrder),
    data: input.eventDate ? formatDate(input.eventDate.toISOString()) : "",
    local: input.location || "",
    programa: withProgram ? input.programText || "" : "",
  };
  return fillCompanionsPlaceholder(template, input.companionNames)
    .replace(/\{\{(\w+)\}\}/g, (_match, key: string) => vars[key] ?? "")
    .split(/\n{2,}/)
    .map(paragraph => paragraph.trim())
    .filter(Boolean)
    .join("\n\n");
}

function whenAndWhere({ eventDate, location }: RsvpMessageInput): string {
  const when = eventDate ? formatDate(eventDate.toISOString()) : null;
  if (when && location) return `, no dia ${when}, em ${location}`;
  if (when) return `, no dia ${when}`;
  if (location) return `, em ${location}`;
  return "";
}

/** WhatsApp message auto-sent to a guest right after they confirm attendance via the public RSVP form. */
export function buildRsvpConfirmedMessage(input: RsvpMessageInput): string {
  if (input.template?.trim()) return renderRsvpTemplate(input.template, input, true);
  const { guestName, brideName, groomName, nameOrder, programText } = input;
  const base = `Olá ${guestName}! ✅ A tua presença no casamento de *${formatCoupleNames(groomName, brideName, nameOrder)}* está confirmada${whenAndWhere(input)}. Estamos muito felizes por celebrar este dia contigo! 💍`;
  return programText ? `${base}\n\n${programText}` : base;
}

/** WhatsApp message auto-sent to a guest right after they decline via the public RSVP form. */
export function buildRsvpDeclinedMessage(input: RsvpMessageInput): string {
  if (input.template?.trim()) return renderRsvpTemplate(input.template, input, false);
  const { guestName, brideName, groomName, nameOrder } = input;
  return `Olá ${guestName}, obrigado por nos avisares. Lamentamos que não possas estar no casamento de *${formatCoupleNames(groomName, brideName, nameOrder)}*${whenAndWhere(input)}, mas ficamos com o teu carinho no coração. 💛`;
}

export function buildRsvpStatusMessage(status: "CONFIRMED" | "DECLINED", input: RsvpMessageInput): string {
  return status === "CONFIRMED" ? buildRsvpConfirmedMessage(input) : buildRsvpDeclinedMessage(input);
}
