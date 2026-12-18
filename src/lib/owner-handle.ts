import { prisma } from "@/lib/db";

/**
 * The handle to stamp on an invitation the user creates
 * (Invitation.ownerHandle, which every link builder reads): theirs on the
 * shared app, null on a couple's instance, where users have none.
 */
export async function ownerHandleFor(userId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { handle: true } });
  return user?.handle ?? null;
}
