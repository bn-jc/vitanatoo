import { prisma } from "@/lib/db";

/**
 * A shared mural (Invitation.shareGuestbook): an invitation with it on shows
 * the messages of every invitation of the same owner that also has it on,
 * e.g. "Sábado" and "Domingo" of a two-day wedding. Each message still
 * belongs to the invitation it was written on (and goes with it if that
 * invitation is deleted), so turning the setting off gives each mural its
 * own messages back.
 *
 * Returns the ids of the invitations whose messages this invitation's mural
 * shows: just its own when it doesn't share. For guests (`publishedOnly`),
 * only published invitations count, as guests never see a draft's messages.
 */
export async function guestbookInvitationIds(
  invitation: { id: string; userId: string; shareGuestbook?: boolean | null },
  { publishedOnly }: { publishedOnly: boolean },
): Promise<string[]> {
  if (!invitation.shareGuestbook) return [invitation.id];
  const sharing = await prisma.invitation.findMany({
    where: {
      userId: invitation.userId,
      shareGuestbook: true,
      ...(publishedOnly ? { status: "PUBLISHED" } : {}),
    },
    select: { id: true },
  });
  const ids = sharing.map((i) => i.id);
  return ids.includes(invitation.id) ? ids : [invitation.id, ...ids];
}
