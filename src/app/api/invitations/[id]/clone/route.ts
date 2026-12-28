import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireOwnedEntity } from "@/lib/apiAuth";
import { toClientInvitation } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { generateUniqueEventSlug } from "@/lib/generateEventSlug";
import { randomCode } from "@/lib/random-code";
import { generateUniqueGuestSlug } from "@/lib/guests/generateGuestSlug";
import { logError } from "@/lib/logger";
import { ownerHandleFor } from "@/lib/owner-handle";
import { newInvitationPlan, peopleLimitRefusal } from "@/lib/plan-limits";

// Invitation columns that must never be copied onto the clone — identity,
// timestamps, its plan (each event has its own), and the URL slug and preview code (regenerated below so they
// don't collide with, or open, the original).
const EXCLUDED_FIELDS = new Set(["id", "slug", "previewCode", "userId", "createdAt", "updatedAt", "planId", "planGrantedAt", "extraGuests", "extraDateOfId"]);

/**
 * Duplicates an invitation's design, content, and settings into a brand
 * new invitation (e.g. cloning a "Sábado" wedding invite into a "Domingo"
 * one). Always starts the clone as a DRAFT with a fresh slug. Guests and
 * seating tables are NOT copied by default —
 * a second day of the same wedding usually has a different guest list —
 * but the caller can opt in via `includeGuests`/`includeTables`. Guest
 * groups come along with the guests (a guest is still "Família da Noiva"
 * on the second day).
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const { session, entity: source, response } = await requireOwnedEntity(
      () => prisma.invitation.findUnique({
        where: { id },
        include: {
          guests: true,
          tables: true,
          guestGroups: true,
        },
      }),
      (inv) => inv.userId
    );
    if (response) return response;

    const rawBody = await req.json().catch(() => ({}));
    const body = sanitizeObject(rawBody);
    const includeGuests = body.includeGuests === true;
    const includeTables = body.includeTables === true;
    const plan = await newInvitationPlan(session.user.id, source);
    if (includeGuests) {
      const refused = await peopleLimitRefusal(plan.planId, source.guests.reduce((sum, g) => sum + g.count, 0));
      if (refused) return NextResponse.json(refused, { status: 403 });
    }
    const newTitle = typeof body.title === "string" && body.title.trim()
      ? body.title.trim()
      : `${source.title} (Cópia)`;

    const clonedData: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(source)) {
      if (EXCLUDED_FIELDS.has(key) || key === "guests" || key === "tables" || key === "guestGroups") continue;
      clonedData[key] = value;
    }

    // Reset everything that's specific to the original event.
    clonedData.title = newTitle;
    clonedData.status = "DRAFT";
    clonedData.slug = await generateUniqueEventSlug(newTitle);
    clonedData.previewCode = randomCode();
    clonedData.ownerHandle = await ownerHandleFor(session.user.id);

    const cloned = await prisma.$transaction(async (tx) => {
      const invitation = await tx.invitation.create({
        data: {
          ...clonedData,
          ...plan,
          userId: session.user.id,
        } as unknown as Prisma.InvitationCreateInput,
      });

      const tableIdMap = new Map<string, string>();
      if (includeTables) {
        for (const table of source.tables) {
          const newTable = await tx.table.create({
            data: {
              name: table.name,
              capacity: table.capacity,
              invitationId: invitation.id,
            },
          });
          tableIdMap.set(table.id, newTable.id);
        }
      }

      if (includeGuests) {
        const groupIdMap = new Map<string, string>();
        for (const group of source.guestGroups) {
          const newGroup = await tx.guestGroup.create({
            data: { name: group.name, invitationId: invitation.id },
          });
          groupIdMap.set(group.id, newGroup.id);
        }

        const takenSlugs = new Set<string>();
        for (const guest of source.guests) {
          const slug = guest.slug
            ? await generateUniqueGuestSlug(invitation.id, guest.name, takenSlugs)
            : null;
          if (slug) takenSlugs.add(slug);

          await tx.guest.create({
            data: {
              name: guest.name,
              slug,
              phone: guest.phone,
              secondPhone: guest.secondPhone,
              count: guest.count,
              status: "PENDING",
              invitationId: invitation.id,
              tableId: includeTables ? tableIdMap.get(guest.tableId ?? "") ?? null : null,
              groupId: groupIdMap.get(guest.groupId ?? "") ?? null,
            },
          });
        }
      }

      return invitation;
    });

    return NextResponse.json(toClientInvitation(cloned));
  } catch (error) {
    logError("Clone invitation", error);
    return NextResponse.json({ error: "Erro ao duplicar convite" }, { status: 500 });
  }
}
