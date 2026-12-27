/**
 * Changing a customer's address (User.handle), from /admin. Every link of
 * theirs starts with it, so the ones already sent under the old one redirect
 * (InvitationFormerHandle, src/app/[eventSlug]/invite-page.tsx), as when an
 * invitation moves to another account. That's per invitation, so the old
 * address is free for someone else and those links still find theirs.
 */
import { Prisma } from "@prisma/client";
import { handleProblem } from "@/lib/customer-handle";
import { prisma } from "@/lib/db";

export type HandleResult = { ok: true; handle: string; from: string | null } | { ok: false; status: number; error: string };
const refuse = (status: number, error: string): HandleResult => ({ ok: false, status, error });

export async function changeHandle(customerId: string, wanted: string): Promise<HandleResult> {
  const handle = wanted.trim().toLowerCase();
  const problem = handleProblem(handle);
  if (problem) return refuse(400, problem);
  const taken = refuse(409, "Este endereço já está em uso.");
  try {
    return await prisma.$transaction(async (tx) => {
      const customer = await tx.user.findUnique({ where: { id: customerId }, select: { handle: true } });
      if (!customer) return refuse(404, "Cliente não encontrado.");
      const from = customer.handle;
      if (from === handle) return { ok: true, handle, from };
      if (await tx.user.findUnique({ where: { handle }, select: { id: true } })) return taken;
      await tx.user.update({ where: { id: customerId }, data: { handle } });
      const invitations = await tx.invitation.findMany({ where: { userId: customerId }, select: { id: true } });
      const ids = invitations.map((inv) => inv.id);
      await tx.invitation.updateMany({ where: { userId: customerId }, data: { ownerHandle: handle } });
      // Back to an address they had before: its links are the real ones again.
      await tx.invitationFormerHandle.deleteMany({ where: { invitationId: { in: ids }, handle } });
      if (from) {
        for (const invitationId of ids) {
          await tx.invitationFormerHandle.upsert({
            where: { invitationId_handle: { invitationId, handle: from } },
            create: { invitationId, handle: from },
            update: {},
          });
        }
      }
      return { ok: true, handle, from };
    });
  } catch (error) {
    // Taken between the check and now.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return taken;
    throw error;
  }
}
