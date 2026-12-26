/**
 * Moving an invitation from one customer's account to another's, from /admin
 * (e.g. one we built in our own account): its guests, tables, groups, mural
 * and message history hang off the invitation, so they come along. What needs
 * doing is its files, which live in their owner's folder (userFolder()), and
 * its links, which carry its owner's handle: the old ones redirect
 * (InvitationFormerHandle, src/app/[eventSlug]/invite-page.tsx).
 */
import { CopyObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import type { Invitation } from "@prisma/client";
import { prisma } from "@/lib/db";
import { invitationType } from "@/lib/invitation-types";
import { logError } from "@/lib/logger";
import { smallPhotoPath } from "@/lib/photo-variants";
import { accountPlan, invitedPeople } from "@/lib/plan-limits";
import { getStoragePublicUrl, s3, STORAGE_BUCKET, userFolder } from "@/lib/storage";

export type MoveResult = { ok: true; from: string } | { ok: false; status: number; error: string };
const refuse = (status: number, error: string): MoveResult => ({ ok: false, status, error });

/** Why the customer's plan can't take this invitation, or null. With no plan yet it can, as they could build it themselves. */
async function planProblem(customerId: string, inv: Invitation): Promise<string | null> {
  const plan = await accountPlan(customerId);
  if (!plan) return null;
  if (plan.eventType && plan.eventType !== invitationType(inv)) {
    return `O plano deste cliente (${plan.name}) é só para ${plan.eventType === "birthday" ? "aniversários" : "casamentos"}. Mude-lhe o plano primeiro.`;
  }
  if (plan.invitationLimit !== null && (await prisma.invitation.count({ where: { userId: customerId } })) >= plan.invitationLimit) {
    return `O plano deste cliente (${plan.name}) não permite mais convites. Mude-lhe o plano primeiro.`;
  }
  if (plan.guestLimit !== null && (await invitedPeople(inv.id)) > plan.guestLimit) {
    return `O convite tem mais pessoas do que o plano deste cliente (${plan.name}) permite. Mude-lhe o plano primeiro.`;
  }
  return null;
}

/** The names of the files in `folder` that any of the record's fields link to (images, music, the gallery's JSON). */
function filesIn(folder: string, record: object): string[] {
  const start = `${getStoragePublicUrl()}/${folder}`;
  const names = new Set<string>();
  for (const value of Object.values(record)) {
    if (typeof value !== "string") continue;
    for (const piece of value.split(start).slice(1)) {
      const name = piece.match(/^[\w.-]+/)?.[0];
      if (name) names.add(name);
    }
  }
  return [...names];
}

/** Copies a file; false when there's none to copy. */
async function copyFile(from: string, to: string): Promise<boolean> {
  try {
    await s3.send(new CopyObjectCommand({
      Bucket: STORAGE_BUCKET,
      CopySource: `${STORAGE_BUCKET}/${from.split("/").map(encodeURIComponent).join("/")}`,
      Key: to,
    }));
    return true;
  } catch (error) {
    const e = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (e.name === "NoSuchKey" || e.$metadata?.httpStatusCode === 404) return false;
    throw error;
  }
}

/** Deletes files with their small copies. A failure only leaves a file behind, so it's logged. */
async function deleteFiles(folder: string, names: string[]) {
  const keys = names.flatMap((name) => [name, smallPhotoPath(name)]).filter((n): n is string => !!n);
  await Promise.all(keys.map((name) =>
    s3.send(new DeleteObjectCommand({ Bucket: STORAGE_BUCKET, Key: folder + name })).catch((e) => logError("Move invitation: delete file", e))));
}

export async function moveInvitation(invitationId: string, customerId: string): Promise<MoveResult> {
  const inv = await prisma.invitation.findUnique({ where: { id: invitationId } });
  if (!inv) return refuse(404, "Convite não encontrado.");
  if (inv.userId === customerId) return refuse(400, "O convite já está na conta deste cliente.");
  const customer = await prisma.user.findUnique({ where: { id: customerId }, select: { id: true, handle: true } });
  if (!customer) return refuse(404, "Cliente não encontrado.");
  // Their links start with it, so without one the invitation couldn't be opened.
  const handle = customer.handle;
  if (!handle) return refuse(400, "Este cliente não tem endereço, por isso não pode receber convites.");
  const problem = await planProblem(customerId, inv);
  if (problem) return refuse(409, problem);

  const from = inv.userId;
  const oldFolder = userFolder(from);
  const newFolder = userFolder(customerId);
  const files = filesIn(oldFolder, inv);
  // Copied first and deleted last: whatever fails, the invitation has its photos.
  const copies = await Promise.allSettled(files.map(async (name) => {
    const small = smallPhotoPath(name);
    if (small) await copyFile(oldFolder + small, newFolder + small);
    return copyFile(oldFolder + name, newFolder + name);
  }));
  const failed = copies.find((c) => c.status === "rejected");
  if (failed) {
    logError("Move invitation: copy files", failed.reason);
    await deleteFiles(newFolder, files);
    return refuse(502, "Não foi possível copiar as fotos. O convite ficou onde estava; tente de novo.");
  }
  const copied = files.filter((_, i) => { const c = copies[i]; return c.status === "fulfilled" && c.value; });

  let moved: boolean;
  try {
    moved = await prisma.$transaction(async (tx) => {
      // Read again: it may have been edited while the files were copied.
      const now = await tx.invitation.findUnique({ where: { id: invitationId }, include: { user: { select: { handle: true } } } });
      if (!now || now.userId !== from) return false;
      const { user, ...fields } = now;
      const base = getStoragePublicUrl();
      const links: Record<string, string> = {};
      for (const [key, value] of Object.entries(fields)) {
        if (typeof value !== "string") continue;
        const updated = copied.reduce((text, name) => text.replaceAll(`${base}/${oldFolder}${name}`, `${base}/${newFolder}${name}`), value);
        if (updated !== value) links[key] = updated;
      }
      const { count } = await tx.invitation.updateMany({
        where: { id: invitationId, userId: from },
        // A mural shared with the old owner's other invitations isn't the new owner's to share.
        data: { ...links, userId: customerId, ownerHandle: handle, shareGuestbook: false },
      });
      if (count === 0) return false;
      // Back with someone who had it before: their links are the real ones again.
      await tx.invitationFormerHandle.deleteMany({ where: { invitationId, handle } });
      if (user.handle) {
        await tx.invitationFormerHandle.upsert({
          where: { invitationId_handle: { invitationId, handle: user.handle } },
          create: { invitationId, handle: user.handle },
          update: {},
        });
      }
      return true;
    });
  } catch (error) {
    await deleteFiles(newFolder, copied);
    throw error;
  }
  if (!moved) {
    await deleteFiles(newFolder, copied);
    return refuse(409, "O convite mudou de conta entretanto. Atualize a página.");
  }

  // The old owner's copies of the invitation (a second day) use the same files.
  try {
    const others = await prisma.invitation.findMany({ where: { userId: from } });
    const stillUsed = new Set(others.flatMap((other) => filesIn(oldFolder, other)));
    await deleteFiles(oldFolder, copied.filter((name) => !stillUsed.has(name)));
  } catch (error) {
    logError("Move invitation: old files", error);
  }
  return { ok: true, from };
}
