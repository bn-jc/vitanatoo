import type { Guest as PrismaGuest, Invitation as PrismaInvitation, Table as PrismaTable } from "@prisma/client";
import { prisma } from "@/lib/db";
import { WENT_OUT } from "@/lib/sent-message-status";
import { isTableRevealed } from "@/lib/invite-image";
import type { WhatsAppTemplate } from "@/lib/whatsapp";
import { chooseGuestTemplate } from "@/lib/whatsapp-templates";

type GuestWithInvitation = Pick<PrismaGuest, "id" | "name" | "slug" | "count" | "status"> & {
  invitation: PrismaInvitation;
  table?: Pick<PrismaTable, "name"> | null;
};

/**
 * Which approved template a WhatsApp from the Messages tab goes as
 * (chooseGuestTemplate()): a guest counts as reached once any message to
 * them went out, by WhatsApp or by hand. `resendInvite` (the guest drawer's
 * "Reenviar convite") sends a guest who hasn't answered the invitation again,
 * reached or not.
 */
export async function guestMessageTemplate(
  guest: GuestWithInvitation,
  inviteLink: string,
  now: Date = new Date(),
  { resendInvite = false }: { resendInvite?: boolean } = {},
): Promise<WhatsAppTemplate | null> {
  const inv = guest.invitation;
  const revealed = isTableRevealed({ showSeating: inv.showSeating, seatingRevealDate: inv.seatingRevealDate?.toISOString() }, now);
  const reached = guest.status === "PENDING" && !resendInvite && (await prisma.sentMessage.count({ where: { guestId: guest.id, status: WENT_OUT } })) > 0;
  return chooseGuestTemplate(inv, guest, { reached, tableName: revealed ? guest.table?.name ?? null : null, inviteLink });
}
