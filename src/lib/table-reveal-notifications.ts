import { formatCoupleNames } from "@/lib/guests/messageTemplates";

export interface TableRevealMessageInput {
  guestName: string;
  brideName: string;
  groomName: string;
  /** Invitation.nameOrder — who's named first. */
  nameOrder?: string | null;
  tableName: string;
  link: string;
}

/** WhatsApp message auto-sent to a guest once their invitation's table map is revealed and they have a table assigned (see POST /api/cron/table-reveal). */
export function buildTableRevealMessage({ guestName, brideName, groomName, nameOrder, tableName, link }: TableRevealMessageInput): string {
  const casal = formatCoupleNames(groomName, brideName, nameOrder);
  return `Olá ${guestName}! 🎉 O mapa de mesas de *${casal}* já foi revelado — a tua mesa é *${tableName}*. Vê todos os detalhes aqui: ${link}`;
}
