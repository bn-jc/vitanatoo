import { formatDate } from "@/lib/date-utils";

export interface RsvpMessageInput {
  guestName: string;
  brideName: string;
  groomName: string;
  eventDate: Date | null;
  location: string | null;
  /** Pre-formatted "🗓️ Programa do Dia\n..." block (see buildProgramText in date-utils.ts), or "" when the program section is off. Only ever appended to the confirmed message — a decline isn't the moment to sell the schedule. */
  programText?: string;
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
  const { guestName, brideName, groomName, programText } = input;
  const base = `Olá ${guestName}! ✅ A tua presença no casamento de *${groomName} & ${brideName}* está confirmada${whenAndWhere(input)}. Estamos muito felizes por celebrar este dia contigo! 💍`;
  return programText ? `${base}\n\n${programText}` : base;
}

/** WhatsApp message auto-sent to a guest right after they decline via the public RSVP form. */
export function buildRsvpDeclinedMessage(input: RsvpMessageInput): string {
  const { guestName, brideName, groomName } = input;
  return `Olá ${guestName}, obrigado por nos avisares. Lamentamos que não possas estar no casamento de *${groomName} & ${brideName}*${whenAndWhere(input)}, mas ficamos com o teu carinho no coração. 💛`;
}

export function buildRsvpStatusMessage(status: "CONFIRMED" | "DECLINED", input: RsvpMessageInput): string {
  return status === "CONFIRMED" ? buildRsvpConfirmedMessage(input) : buildRsvpDeclinedMessage(input);
}
