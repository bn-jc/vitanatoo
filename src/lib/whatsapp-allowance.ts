/**
 * On the shared app (INSTANCE_MODE=platform) the invitation, reminder, the
 * day's details, thank-you and gift-list WhatsApps go from our number, so
 * each invitation needs our approval first, with how many guests it may
 * reach (`Invitation.whatsappGuestLimit`, set in /admin; null = not approved).
 * A guest counts once, the first time one of those messages goes to them
 * (`Guest.whatsappCountedAt`); later messages to the same guest are free.
 * Replies to a guest's RSVP never need approval and never count. Sending by
 * hand, from the owner's own WhatsApp, always works. A couple's own instance
 * has no such limit.
 */
import { prisma } from "@/lib/db";
import { isPlatformInstance } from "@/lib/instance-mode";

export const WHATSAPP_NOT_APPROVED =
  "O envio por WhatsApp deste convite ainda aguarda a aprovação da Vitana. Entretanto, pode enviar do seu próprio WhatsApp.";

export function whatsAppLimitReached(limit: number): string {
  return `Este convite já chegou ao limite de ${limit} convidados por WhatsApp. Fale connosco para o aumentar.`;
}

export interface WhatsAppAllowance {
  /** Whether approval applies here at all (only on the shared app). */
  applies: boolean;
  approved: boolean;
  limit: number | null;
  /** Guests already counted. */
  used: number;
}

export async function whatsAppAllowance(invitation: { id: string; whatsappGuestLimit: number | null }): Promise<WhatsAppAllowance> {
  if (!isPlatformInstance()) return { applies: false, approved: true, limit: null, used: 0 };
  const limit = invitation.whatsappGuestLimit;
  const used = await prisma.guest.count({ where: { invitationId: invitation.id, whatsappCountedAt: { not: null } } });
  return { applies: true, approved: limit !== null, limit, used };
}

/**
 * Whether a counted WhatsApp may go to this guest now: null if so, else why
 * not, to show the owner. A guest already counted can always get more.
 */
export async function whatsAppRefusal(
  invitation: { id: string; whatsappGuestLimit: number | null },
  guest: { whatsappCountedAt: Date | null },
): Promise<string | null> {
  if (!isPlatformInstance()) return null;
  const limit = invitation.whatsappGuestLimit;
  if (limit === null) return WHATSAPP_NOT_APPROVED;
  if (guest.whatsappCountedAt) return null;
  const used = await prisma.guest.count({ where: { invitationId: invitation.id, whatsappCountedAt: { not: null } } });
  return used < limit ? null : whatsAppLimitReached(limit);
}

/** Counts the guest, the first time a counted WhatsApp went to them. */
export function countedGuestData(guest: { whatsappCountedAt: Date | null }, now = new Date()): { whatsappCountedAt?: Date } {
  return isPlatformInstance() && !guest.whatsappCountedAt ? { whatsappCountedAt: now } : {};
}
