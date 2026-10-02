import { formatDate } from "@/lib/date-utils";
import { formatCoupleNames } from "@/lib/couple-names";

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
  const { guestName, brideName, groomName, nameOrder, programText } = input;
  const base = `Olá ${guestName}! ✅ A tua presença no casamento de *${formatCoupleNames(groomName, brideName, nameOrder)}* está confirmada${whenAndWhere(input)}. Estamos muito felizes por celebrar este dia contigo! 💍`;
  return programText ? `${base}\n\n${programText}` : base;
}

/** WhatsApp message auto-sent to a guest right after they decline via the public RSVP form. */
export function buildRsvpDeclinedMessage(input: RsvpMessageInput): string {
  const { guestName, brideName, groomName, nameOrder } = input;
  return `Olá ${guestName}, obrigado por nos avisares. Lamentamos que não possas estar no casamento de *${formatCoupleNames(groomName, brideName, nameOrder)}*${whenAndWhere(input)}, mas ficamos com o teu carinho no coração. 💛`;
}

export function buildRsvpStatusMessage(status: "CONFIRMED" | "DECLINED", input: RsvpMessageInput): string {
  return status === "CONFIRMED" ? buildRsvpConfirmedMessage(input) : buildRsvpDeclinedMessage(input);
}
