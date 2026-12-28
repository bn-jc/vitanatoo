import type { Invitation } from "@prisma/client";
import { prisma } from "@/lib/db";
import { deleteInvitationAssets, filesIn, userFolder } from "@/lib/storage";

/**
 * Deletes an invitation for good: its files, then the row, which takes its
 * guests, tables, messages and sent messages with it. A copy ("Duplicar",
 * e.g. the second day) shows the same photo, video and music files as its
 * original, so a file another of the owner's invitations uses stays.
 */
export async function deleteInvitationWithFiles(invitation: Invitation): Promise<void> {
  const others = await prisma.invitation.findMany({ where: { userId: invitation.userId, id: { not: invitation.id } } });
  const folder = userFolder(invitation.userId);
  await deleteInvitationAssets(invitation, new Set(others.flatMap((other) => filesIn(folder, other))));
  await prisma.invitation.delete({ where: { id: invitation.id } });
}
