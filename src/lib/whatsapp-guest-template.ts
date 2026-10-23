import type { Guest as PrismaGuest, Invitation as PrismaInvitation, Table as PrismaTable } from "@prisma/client";
import { prisma } from "@/lib/db";
import { isTableRevealed } from "@/lib/invite-image";
import type { WhatsAppTemplate } from "@/lib/whatsapp-meta";
import { infoTemplate, inviteTemplate, reminderTemplate } from "@/lib/whatsapp-meta-templates";

type GuestWithInvitation = Pick<PrismaGuest, "id" | "name" | "slug" | "count" | "status"> & {
  invitation: PrismaInvitation;
  table?: Pick<PrismaTable, "name"> | null;
};

/**
 * Which approved template a message from the Messages tab goes as, with
 * Meta: mirrors the tab's own buckets (resolveTemplateForGuest()) — the
 * invitation to a guest never reached before, the reminder to one who was
 * but hasn't answered, the day's details (and table, once revealed) to one
 * who confirmed. Null for a guest who declined: there's no template for them.
 */
export async function guestMessageTemplate(guest: GuestWithInvitation, inviteLink: string, now: Date = new Date()): Promise<WhatsAppTemplate | null> {
  const inv = guest.invitation;
  if (guest.status === "CONFIRMED") {
    const tableName = guest.table && isTableRevealed({ showSeating: inv.showSeating, seatingRevealDate: inv.seatingRevealDate?.toISOString() }, now) ? guest.table.name : null;
    return infoTemplate(inv, guest, "details", tableName);
  }
  if (guest.status !== "PENDING") return null;
  const reached = await prisma.sentMessage.count({ where: { guestId: guest.id, channel: "WHATSAPP", status: "SENT" } });
  return reached > 0 ? reminderTemplate(inv, guest) : inviteTemplate(inv, guest, inviteLink);
}
