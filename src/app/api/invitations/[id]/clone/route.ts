import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { toClientInvitation } from "@/lib/db-utils";
import { sanitizeObject } from "@/lib/sanitize";
import { generateUniqueEventSlug } from "@/lib/generateEventSlug";
import { generateUniqueGuestSlug } from "@/lib/guests/generateGuestSlug";
import type { RegistryItem } from "@/lib/invitations";

// Invitation columns that must never be copied onto the clone — identity,
// timestamps, and the URL slug (regenerated below so it doesn't collide
// with the original).
const EXCLUDED_FIELDS = new Set(["id", "slug", "userId", "createdAt", "updatedAt"]);

/**
 * Duplicates an invitation's design, content, and settings into a brand
 * new invitation (e.g. cloning a "Sábado" wedding invite into a "Domingo"
 * one). Always starts the clone as a DRAFT with a fresh slug and a
 * registry with every claim cleared, since those are specific to the
 * original event. Guests and seating tables are NOT copied by default —
 * a second day of the same wedding usually has a different guest list —
 * but the caller can opt in via `includeGuests`/`includeTables`.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const source = await prisma.invitation.findUnique({
      where: { id },
      include: {
        guests: true,
        tables: true,
      },
    });

    if (!source || source.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawBody = await req.json().catch(() => ({}));
    const body = sanitizeObject(rawBody);
    const includeGuests = body.includeGuests === true;
    const includeTables = body.includeTables === true;
    const newTitle = typeof body.title === "string" && body.title.trim()
      ? body.title.trim()
      : `${source.title} (Cópia)`;

    const clonedData: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(source)) {
      if (EXCLUDED_FIELDS.has(key) || key === "guests" || key === "tables") continue;
      clonedData[key] = value;
    }

    // Reset everything that's specific to the original event.
    clonedData.title = newTitle;
    clonedData.status = "DRAFT";
    clonedData.slug = await generateUniqueEventSlug(newTitle);

    if (source.registryItems) {
      const items: RegistryItem[] = JSON.parse(source.registryItems);
      clonedData.registryItems = JSON.stringify(
        items.map((item) => ({ ...item, claimed: false, claimedBy: undefined }))
      );
    }

    const cloned = await prisma.$transaction(async (tx) => {
      const invitation = await tx.invitation.create({
        data: {
          ...clonedData,
          userId: session.user.id,
        } as any,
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
              count: guest.count,
              status: "PENDING",
              invitationId: invitation.id,
              tableId: includeTables ? tableIdMap.get(guest.tableId ?? "") ?? null : null,
            },
          });
        }
      }

      return invitation;
    });

    return NextResponse.json(toClientInvitation(cloned));
  } catch (error) {
    console.error("Clone invitation error:", error);
    return NextResponse.json({ error: "Erro ao duplicar convite" }, { status: 500 });
  }
}
